// =====================================================
// 売上データ月次サマリーダッシュボード
// =====================================================

/**
 * メイン処理：売上データを集計してサマリーシートに書き込み、チャートを更新する
 * トリガーからも手動実行でも呼び出し可能
 */
function updateSummaryDashboard() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // シートの取得（なければ新規作成）
  const dataSheet = ss.getSheetByName('売上データ');
  if (!dataSheet) {
    throw new Error('「売上データ」シートが見つかりません');
  }

  let summarySheet = ss.getSheetByName('月次サマリー');
  if (!summarySheet) {
    summarySheet = ss.insertSheet('月次サマリー');
  }

  // 売上データを読み込む（1行目はヘッダーとして除外）
  const lastRow = dataSheet.getLastRow();
  if (lastRow < 2) {
    Logger.log('売上データが存在しません');
    return;
  }

  const data = dataSheet.getRange(2, 1, lastRow - 1, 4).getValues();

  // 月ごとに集計する
  const monthlyMap = {};

  data.forEach(row => {
    const dateVal = row[0];
    const amount  = row[3];

    // 日付が空または金額が数値でない行はスキップ
    if (!dateVal || typeof amount !== 'number' || isNaN(amount)) return;

    const date = new Date(dateVal);
    if (isNaN(date.getTime())) return;

    // 集計キーを「YYYY-MM」形式で作成し、表示ラベルを「YYYY年M月」に
    const year  = date.getFullYear();
    const month = date.getMonth() + 1;
    const key   = `${year}-${String(month).padStart(2, '0')}`;
    const label = `${year}年${month}月`;

    if (!monthlyMap[key]) {
      monthlyMap[key] = { label, total: 0, count: 0 };
    }
    monthlyMap[key].total += amount;
    monthlyMap[key].count += 1;
  });

  // キーで昇順ソートして配列に変換
  const sortedKeys = Object.keys(monthlyMap).sort();
  const summaryRows = sortedKeys.map(key => [
    monthlyMap[key].label,
    monthlyMap[key].total,
    monthlyMap[key].count
  ]);

  // サマリーシートをクリアしてヘッダーとデータを書き込む
  summarySheet.clearContents();
  summarySheet.clearFormats();

  const headers = [['月', '合計売上', '件数']];
  summarySheet.getRange(1, 1, 1, 3).setValues(headers);

  // ヘッダー行を太字・背景色で装飾
  const headerRange = summarySheet.getRange(1, 1, 1, 3);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#4a90d9');
  headerRange.setFontColor('#ffffff');

  if (summaryRows.length > 0) {
    summarySheet.getRange(2, 1, summaryRows.length, 3).setValues(summaryRows);

    // 合計売上列を通貨フォーマットに設定
    summarySheet.getRange(2, 2, summaryRows.length, 1)
      .setNumberFormat('¥#,##0');
  }

  // 列幅を自動調整
  summarySheet.autoResizeColumns(1, 3);

  // 棒グラフを作成・更新する
  updateBarChart(ss, summarySheet, summaryRows.length);

  Logger.log(`月次サマリーを更新しました（${summaryRows.length}ヶ月分）`);
}

/**
 * 月次推移の棒グラフを作成または既存グラフを置き換える
 *
 * @param {Spreadsheet} ss           - スプレッドシートオブジェクト
 * @param {Sheet}       summarySheet - 月次サマリーシート
 * @param {number}      dataRowCount - データ行数（ヘッダー除く）
 */
function updateBarChart(ss, summarySheet, dataRowCount) {
  // 既存のチャートをすべて削除してから再作成する
  const existingCharts = summarySheet.getCharts();
  existingCharts.forEach(chart => summarySheet.removeChart(chart));

  if (dataRowCount === 0) return;

  // グラフのデータ範囲：月ラベル（A列）と合計売上（B列）
  const dataRange = summarySheet.getRange(1, 1, dataRowCount + 1, 2);

  const chart = summarySheet.newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(dataRange)
    .setPosition(dataRowCount + 3, 1, 0, 0)  // データの下に配置
    .setOption('title', '月次売上推移')
    .setOption('hAxis.title', '月')
    .setOption('vAxis.title', '売上金額（円）')
    .setOption('legend.position', 'none')
    .setOption('width', 600)
    .setOption('height', 350)
    .setOption('colors', ['#4a90d9'])
    .build();

  summarySheet.insertChart(chart);
}

/**
 * 毎朝9時に自動実行するトリガーを登録する
 * この関数はGASエディタで一度だけ手動実行してください。
 * 以降は毎朝9時に updateSummaryDashboard() が自動で実行されます。
 */
function setDailyTrigger() {
  // 既存の同名トリガーを削除して重複登録を防ぐ
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === 'updateSummaryDashboard') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  // 毎日9:00〜10:00の間に実行するトリガーを新規登録
  ScriptApp.newTrigger('updateSummaryDashboard')
    .timeBased()
    .everyDays(1)
    .atHour(9)
    .create();

  Logger.log('毎朝9時の自動実行トリガーを登録しました');
}
