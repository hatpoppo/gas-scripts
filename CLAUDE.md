# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

Google Apps Script (GAS) のスクリプト置き場。`.gs` ファイルをローカルで編集し、GASエディタ（または clasp）にコピー・デプロイして使用する。

## デプロイ方法

### 手動コピー（clasp未使用の場合）
1. [script.google.com](https://script.google.com) でプロジェクトを開く
2. `.gs` ファイルの内容をエディタに貼り付けて保存

### clasp を使う場合
```bash
npm install -g @google/clasp
clasp login
clasp push   # ローカル → GAS へアップロード
clasp pull   # GAS → ローカルへ同期
```

## スクリプト一覧と実行手順

### `summary_dashboard.gs` — 売上月次サマリーダッシュボード

**前提となるスプレッドシート構造：**
- `売上データ` シート：A列=日付 / B列=担当者名 / C列=商品名 / D列=金額
- `月次サマリー` シート：スクリプトが自動生成するため事前作成不要

**GASエディタでの実行順序：**
1. `setDailyTrigger` を一度だけ手動実行 → 毎朝9時のトリガーが登録される
2. 以降は `updateSummaryDashboard` が毎日自動実行される
3. 即時確認したい場合は `updateSummaryDashboard` を直接実行

## アーキテクチャの要点

### データフロー
```
売上データシート（生データ）
  └─ getValues() で全行取得
       └─ 月キー(YYYY-MM)でインメモリ集計（monthlyMap）
            └─ キーでソート後、月次サマリーシートに書き込み
                 └─ updateBarChart() で棒グラフを再描画
```

### 冪等性の担保
- `summarySheet.clearContents()` + `clearFormats()` で毎回全消去してから書き直す
- チャートも `removeChart()` で全削除後に再作成する
- `setDailyTrigger` は登録前に既存トリガーを削除して重複を防ぐ

## コーディング規約

- コメントは日本語で記述する
- GAS の API 呼び出し（`getValues` / `setValues`）はまとめて行い、ループ内での個別呼び出しは避ける（API コール削減のため）
