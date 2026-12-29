# ライブカメラ

[日本](https://3fes3fes-droid.github.io/mitsuyasu/livecam/) ・ [世界](https://3fes3fes-droid.github.io/mitsuyasu/livecam/#world) ・ [更新履歴](https://github.com/3fes3fes-droid/mitsuyasu/actions/workflows/livecam-refresh.yml)

画面と配信一覧を GitHub Pages で公開し、GitHub Actions で公開データを定期的に収集する。映像・写真はブラウザが各配信元から直接表示する。利用者の端末へのインストールやログインは不要。

## 配置と更新

- main の livecam フォルダに画面・編集元・初期データを収録。映像の埋め込みが制限されている場合は YouTube へのリンクを表示する。お気に入りやレイアウトは端末のブラウザに保存する。
- Livecam public feeds は10分ごとの実行を予約し、livecam-data ブランチの status.json、extra.json、photos.json を更新する。実行時刻は GitHub の混雑で遅れることがある。手動で更新する場合は上の更新履歴から Run workflow を実行する。
- status.json は鉄道、店舗、施設の待ち時間、気象情報を収録。気象観測はブラウザでも取得する。車内混雑は取得日時付きの保存分と NAVITIME のリンクを表示する。
- extra.json は全国の配信と催しを収録。配信は約1時間ごと、催しは日付が変わったときと約6時間ごとに取得する。
- 定点写真の最新画像は約2分ごとに配信元へ確認。拡大時の履歴再生は WebP では実際に読み込めた撮影分、JPG では photos.json に記録した配信元の撮影日時とファイル名を使う。撮影時刻を確認できない画像には取得先のみを表示する。
- data/cams.json の retiredPictures に配信終了を確認した地点を保存。復旧した場合は status と実際の画像を確認し pictures へ戻す。

## ビルド

Node.js 22 以上で livecam ディレクトリから実行。

```sh
npm install
npm run build
```

編集元は src/app と src/index.jsx。生成した bundle.js、bundle.css と index.html のバージョン番号も一緒に更新する。カメラの編集元は data/cams.json と src/lib/world.json。収集処理は src/lib/feed.mjs と src/update.mjs。GitHub の所有者、リポジトリ名やデータブランチが変わる場合は src/app/hooks.js の dataRoot も更新する。
