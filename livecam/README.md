# ライブカメラ

[公開ページ](https://3fes3fes-droid.github.io/mitsuyasu/livecam/) ・ [世界](https://3fes3fes-droid.github.io/mitsuyasu/livecam/#world) ・ [更新状況](https://github.com/3fes3fes-droid/mitsuyasu/actions/workflows/livecam-refresh.yml)

## 配置と更新

- main の livecam フォルダを GitHub Pages で公開。静的な画面、国内のカメラと観測所、イベント、保存写真、世界の動画一覧はこのフォルダに収録。
- GitHub Actions の Livecam public feeds が10分間隔のスケジュールで公開情報を取得。実行時刻は混雑によって前後する。livecam-data ブランチに status.json と extra.json を保存する。配信一覧は約1時間ごと、イベントは日本の日付が切り替わった後と約6時間ごとに取得する。
- 画面を開いている間、気象観測はブラウザからも取得する。撮影時刻、定点写真の履歴、鉄道運行などは別の Cloudflare Worker「ライブカメラ更新API（GitHub用）」が補う。このAPIは残す。接続先は src/app/hooks.js の apiRoot に記載。
- データが取れないときは前回の取得時刻や保存表示を確認する。車内混雑の保存データは取得日時付き。最新の投稿は混雑タブの NAVITIME リンクで確認できる。
- 配信元の設定によって埋め込み再生できないときは YouTube へのリンクを表示。お気に入りやレイアウトは端末のブラウザに保存する。

## 変更方法

Node.js 22 以上で、このディレクトリから実行。

```sh
npm install
npm run build
```

画面の編集元は src/app と src/index.jsx。生成された bundle.js と bundle.css もコミットし、index.html の読み込みバージョンを変更する。カメラ一覧は data/cams.json と src/lib/world.json。取り込み処理は src/lib/feed.mjs と src/update.mjs。更新を手動実行するには上記リンクから Run workflow を使う。

API のソースは src/worker.mjs。カメラの変更や API 修正時は次のコマンドで配信用の ES モジュールを作り、同じ Worker に再配置する。

```sh
node src/build-worker.mjs worker.js
```

配信先を変更する場合は、API 側の許可オリジン、画面側の apiRoot と dataRoot を合わせて変更する。
