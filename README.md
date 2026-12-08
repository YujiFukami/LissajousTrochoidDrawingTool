# 曼荼羅エクストリーム

リサージュ曲線とトロコイド曲線を組み合わせた幾何学模様を作成できるWeb作図ツールです。パラメータ、配色、線幅を調整しながら図形を描画し（画面と PNG・JPG は Canvas に1区間ずつ描くので、細い線は重なるほど濃くなります。SVG 保存はベクターのまま）、画像保存、URL共有、アニメーション再生ができます。

公開URL:

https://mandala.softex-celware.com/

（2026-12-08 の v1.4.0 で Render から Cloudflare Pages に移しました。旧アドレス https://lissajoustrochoiddrawingtool.onrender.com/ は新アドレスへ 301 転送します）

## 主な機能

- リサージュ曲線 x トロコイド曲線の描画（Canvas。細い線は重なるほど濃くなる）
- `R`, `r`, `D`, `N`, `a`, `b`, `M` のパラメータ調整
- 数字おまかせによる見栄え重視のランダム生成
- 背景グラデーション、線色、線幅の変更
- 色おまかせによる配色テーマ生成
- SVG / PNG / JPG ダウンロード
- URLクエリによる図形状態の共有
- X共有リンク生成
- 開始状態と終了状態を指定した補間アニメーション再生
- ズーム、パン、タッチ操作（最大10000%）
- 拡大表示を維持したままのパラメーター調整・アニメーション再生
- SEO meta、OGP、JSON-LD、robots.txt、sitemap.xml対応

## ローカル起動

Node.js 18以上が必要です。

```powershell
npm install
npm start
```

起動後、以下を開きます。

```text
http://localhost:3000/
```

## URL共有

現在の図形状態はURLクエリに保存されます。

```text
https://mandala.softex-celware.com/?R=9&r=4&D=0.71&N=21&a=6.911&b=-6.911&M=344&inner=ffffff&outer=ffffff&line=000000&lw=0.05&print=1
```

## 数学的原理の記事

リサージュ曲線と内トロコイドを組み合わせた計算原理は [Article.html](Article.html)（公開時は `/Article`）にまとめています。
7つのパラメーターが各基礎曲線にどう効くかを同時確認する連動ビューは [Learning.html](Learning.html) です。

## アニメーション

1. 図形を作り、`開始に設定` を押します。
2. 別の図形を作り、`終了に設定` を押します。
3. 秒数を入力して `再生` を押します。
4. `開始へ戻す` / `終了へ戻す` で保存した状態を再適用できます。
5. 位置スライダーでアニメーションの途中状態を確認できます。

数値パラメータ、背景色、線色、線幅が補間されます。

## バージョン情報

アプリ画面の `Version` リンクから別タブで確認できます。

詳細な更新履歴は [CHANGELOG.md](CHANGELOG.md)、運用ルールは [VERSIONING.md](VERSIONING.md) を参照してください。

## 公開（Cloudflare Pages）

公開用のファイルだけを `dist/` に集めて、Cloudflare Pages のプロジェクト `mandala-extreme` に上げます。

```powershell
npm.cmd run deploy
```

- 正式なアドレス：https://mandala.softex-celware.com/ （Wix の DNS に CNAME `mandala` → `mandala-extreme.pages.dev`）
- `mandala-extreme.pages.dev` は `_headers` で検索に載せない（noindex）
- `/Top`・`/Top.html` は `_redirects` で `/` へ転送
- 公開するファイルを増やしたら `scripts/build-dist.js` の一覧に足す
- Render（旧アドレス）は静的サイト。Publish Directory を `render-redirect-only`（中身なし）にし、Redirects/Rewrites に `/*` → `https://mandala.softex-celware.com/*`（Redirect）を入れて、全 URL を新アドレスの同じパスへ 301 転送している（2026-12-08）
  - 設定画面：https://dashboard.render.com/static/srv-cjk20mdk5scs739gjk60/redirects
  - Render の静的サイトは、ファイルがあるパスではルールより先にファイルを返す。だから公開フォルダを空にしている
  - Render の転送先の書き方は `:splat` ではなく `*`
  - 各ページ頭の onrender.com 用の小さな転送処理と `Top.html` は、その前のつなぎとして残っている（今は使われない）

## GitHubへpushする場合

```bat
push_to_github.bat "Update app"
```

## ライセンス

MIT License
