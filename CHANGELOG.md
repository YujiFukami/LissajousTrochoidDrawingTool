# Changelog

## 1.7.3 - 2026-12-10

- Split auto show into two buttons: "おまかせ再生 / Auto show" runs inside the drawing on the left (an overlay canvas in the drawing container), and "全画面 / Full screen" is the previous full-screen show. Same scenes, 50 s scene changes and speeds.
- The inline show puts a small bar right of the zoom buttons (pause, next, speed, exit) and updates the R, r, D, N, a, b, M boxes/sliders and the three colors about 10 times a second.
- Stopping the inline show (exit, pressing the button again, Esc, or touching the control panel) restores the pattern from before it started, because the moving pattern (fractional R/r, per-scene point count and line width) cannot be reproduced exactly by the drawing page.

## 1.7.2 - 2026-12-10

- The address bar no longer changes while you draw (removed `history.replaceState` on every redraw). The pattern URL (`?R=…`) is built only when sharing; the language switch builds it too.
- "Share" opens a menu: Post on X (intent with text + URL), Share on Facebook (sharer.php), Share with image (Web Share API with a 1080×1080 PNG, shown only when `navigator.canShare({files})` works — phones, Windows Chrome/Edge — for Instagram, TikTok, LINE…), Copy link. The PNG is rendered when the menu opens so the share keeps the user gesture.
- After saving a video, the dialog shows "Share video" when the device can share MP4 files.
- Default line width 0.05 → 0.017.

## 1.7.1 - 2026-12-08

- Added English versions of the math explanation (`/en/Article`) and the 7-parameter viewer (`/en/Learning`), with hreflang on both languages, a "日本語｜English" switch, and sitemap entries. The English app and guide now link to them. Version history stays Japanese.

## 1.7.0 - 2026-12-08

- Added an English version: `/en/` (drawing app) and `/en/Guide` (guide, parameters, examples, FAQ), written for English search ("online spirograph", "mandala generator", "string art", SVG for pen plotters / laser cutters). `script.js` picks its messages from `<html lang>` (`L(ja, en)`); the share URL and tweet text follow the page language. hreflang (ja / en / x-default = en) on both versions and in `sitemap.xml`. Article, Learning and Version stay Japanese.
- Added a "日本語｜English" switch next to the title (app) and in the guide nav. On the app it keeps the current pattern (`?R=…`).
- Added the how-to video (YouTube): `howto-video.js` holds the video URL in one place. It shows a "遊び方動画 / How-to video" button in the app link bar (plays in a modal) and a video section at the top of both guides. The player loads youtube-nocookie only after a click; English pages turn on English captions. VideoObject structured data on both guides; FAQPage on the English guide.
- `vendor/mp4-muxer.js` is now loaded with a path that also works from `/en/`.
- Local server (`app.js`): `/en/` serves `en/index.html`; added the `.webp` MIME type.

## 1.6.0 - 2026-12-08

- Redesigned the panel buttons: 操作 / 色 / 出力と共有 are compact tool bars (icon left, short label right) placed on the section heading row, so the whole panel fits on a desktop screen without scrolling, (random buttons green, others white). Animation: gray "開始に設定" / "終了に設定" buttons that show a check when set, on the heading row, and one dark player bar (labeled "開始に戻る", play, stop, labeled "終了に戻る", progress slider, percent, and the last action message). The X share button uses the current X logo.
- Added "おまかせ再生" (auto show): a fullscreen view that keeps morphing the pattern. Each scene keeps N, M and a/b (b = ±a) fixed and moves R, r, D with two slow overlapping waves; the (R−r)/r drift is limited so the fastest point moves at most ~0.9 rad/s of phase (θ reaches 2πN·count/M). The point count is fixed per scene (same rule as the drawing page) and dense scenes get thinner lines so overlaps shade. Hue rotates slowly, the figure spins once per 5 min, and every 50 s a new random scene cross-fades in (4 s). The first scene starts from the current drawing. Controls: pause, next, speed (slow/normal/fast), exit; keys Space / → / Esc.
- Added MP4 video export of the animation ("動画" button in 出力と共有): renders each frame of start→end to a 1080x1080 canvas, encodes with WebCodecs (H.264, VP9 fallback) at 30 fps / 12 Mbps and muxes with mp4-muxer 5.2.2 (MIT, vendored in `vendor/`, loaded only when used). Shows a progress dialog with a cancel button, and restores the pattern afterwards.
- Added "白地に黒" / "黒地に白" buttons next to the colors: set inner/outer to white (black) and line/fill color to black (white) in one click. Fill mode, opacity and line width stay.
- Arrow Up/Down in a number box steps the value by the slider step (Shift: 10 steps), clamped to the slider range, and redraws.
- Added fill, switched with three toggle buttons in the color panel: 線のみ / 塗り＋線 / 塗りのみ. The fill is even-odd (same as Excel freeforms), with a fill color and opacity (0-100%). URL: `fill=evenodd`, `ln=0` for no lines. Touching the fill color or opacity while "線のみ" is selected switches to "塗り＋線". The curve is closed from the last point back to the first. Fill is drawn under the lines, included in SVG (`polygon` with `fill-rule`), PNG/JPG, the share URL (`fill`, `fc`, `fo`), and animations (color/opacity interpolate; turning fill on/off fades the opacity). "色おまかせ" also picks a fill color (between the line and outer colors) but keeps the fill mode and opacity.
- Moved the "about / how to use / examples / FAQ" section from under the drawing app to a separate page, `Guide.html` (`/Guide`). The drawing page no longer scrolls, so the drawing and the panel are always in view. The panel button "使い方・作例" opens the guide in a new tab, and Article/Learning/Version link to it too.
- The developer logo now sits on a light green-gray gradient instead of black, with a faint shadow so the gray letters stay readable.
- Search: the title, description, and about text now mention "スピログラフ" (Spirograph) and "糸かけ曼荼羅" (string-art mandala), and two FAQ entries were added about them.
- Replaced the text-only example list with a gallery of 8 example images (`examples/*.webp`), including two string-art style patterns. Each image opens the drawing page with that pattern.
- Added `/Guide` and its example images to `sitemap.xml` (image sitemap).

## 1.5.0 - 2026-12-08

- Draw the curve on a Canvas, one segment at a time, instead of an SVG polyline. Lines thinner than one pixel are now drawn faint, and get darker where they overlap (like a pencil), so very fine patterns are possible again.
- Removed the one-device-pixel minimum from v1.3.3 and lowered the line width slider minimum to 0.001 (step 0.001).
- PNG/JPG export uses the same Canvas drawing at 2000px, with the line width scaled to match the screen. JPG export now really writes JPEG.
- SVG export keeps the vector curve (with the line width as set, no minimum).
- "色おまかせ" (random colors) now changes only the colors and keeps the line width.
- The +/- zoom buttons now zoom around the center of the view.
- Added a favicon (gold hypotrochoid "petal" on navy): `favicon.ico` (16/32/48), `favicon.svg`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, and `site.webmanifest`.

## 1.4.0 - 2026-12-08

- Moved hosting from Render to Cloudflare Pages at `https://mandala.softex-celware.com/`.
- Made `/` the single canonical URL for the drawing page (renamed `Top.html` to `index.html`; `/Top` and `/Top.html` redirect to `/` with the query string kept).
- The old Render service turned out to be a Static Site (so `app.js` does not run there). Each page now has a small script that moves visitors on `*.onrender.com` to the same page on the new domain with the query kept, and `Top.html` is kept only for Render's `/Top` (not deployed to Cloudflare Pages).
- Changed `app.js` (local server) to serve clean URLs like Cloudflare Pages and to 301 the old host if it is ever run as a Node service.
- Added a crawlable "about" section under the drawing app: what the tool is, how to use it, the meaning of the 7 parameters, examples, and FAQ.
- Added canonical URLs and OGP tags to `Article`, `Learning`, and `Version`, and switched internal links to clean URLs.
- Added a 1200x630 `og.png` share image and switched the Twitter card to `summary_large_image`.
- Updated `robots.txt` and `sitemap.xml` for the new domain.
- Added `_redirects` and `_headers` (noindex on `*.pages.dev`) for Cloudflare Pages.
- Added `npm run build` (collects the public files into `dist/`) and `npm run deploy` (deploys `dist/` with wrangler).

## 1.3.3 - 2026-08-25

- Fixed the faded, blurry curve rendering caused by sub-pixel stroke widths in current Chrome.
- Resolved the line width against device pixels so the curve always renders at least one device pixel wide.
- Made the line width slider affect the on-screen thickness (0.05 stays the previous hairline look, 0.2 draws about four pixels).
- Limited zoom out to 100% so the area outside the drawing frame is no longer shown.
- Clamped panning to the drawing area at every zoom level.
- Applied the same minimum stroke width to the curves in `Article.html` and `Learning.html`.

## 1.3.2 - 2026-05-06

- Added an "apply to drawing page" button to `Learning.html`.
- Converted the linked learning view's current seven parameters into `Top.html` URL parameters.
- Included white background, orange line, line width, and printed-parameter settings in the generated drawing URL.

## 1.3.1 - 2026-05-06

- Added rolling-circle position sliders to the hypocycloid and hypotrochoid views in `Article.html` and `Learning.html`.
- Added play and stop controls so learners can watch the inner circle roll until the curve closes.
- Kept the full trajectory visible while animating the current inner circle, center point, trace point, and radius line.

## 1.3.0 - 2026-05-06

- Added `Learning.html` as a 7-parameter linked learning view.
- Added simultaneous views for the hypocycloid, hypotrochoid, Lissajous curve, N/M connection, and final combined curve.
- Added generator-circle overlays to the learning views for the hypocycloid and hypotrochoid.
- Linked the learning view from the main drawing page and mathematical principle article.
- Improved the learning view layout so the six boxes fit better in one landscape desktop screen.
- Updated article defaults, sitemap entries, and version documentation.

## 1.2.0 - 2026-05-05

- Increased maximum zoom from 1000% to 10000%.
- Improved zoom button scaling so high magnification can be reached with fewer clicks.
- Preserved the current zoom and pan position when parameters, colors, line width, and animation frames redraw the SVG.
- Added animation restore buttons for saved start and end states.
- Added an animation progress slider for scrubbing intermediate positions.
- Updated version metadata and release notes for the new animation and zoom workflow.

## 1.1.0 - 2026-05-05

- Added a dedicated version information page opened from the main UI.
- Added versioning rules and release checklist.
- Improved responsive split layout so the drawing area remains visible and the control panel scrolls independently.
- Added parameter animation playback between saved start and end states.
- Added SEO metadata, canonical URL, OGP, Twitter card, JSON-LD structured data, robots.txt, and sitemap.xml.
- Added Google Search Console verification meta tag.
- Added favicon and app icon.
- Added SOFTEX-CELWARE logo and homepage link.
- Added URL-based drawing state restoration and share URLs.
- Improved random color themes and random parameter generation.
- Improved parameter text contrast over light and dark backgrounds.
- Replaced Express dependency with a Node.js standard-library static server.
- Added GitHub push helper batch file.

## 1.0.9 - 2025-07-01

- Added zoom and pan support for SVG drawings.
- Added mouse wheel zoom, drag pan, touch pan, pinch zoom, and double-tap reset.
- Added zoom control buttons and zoom percentage display.
- Refactored the drawing logic into feature-focused classes.
- Improved SVG / PNG / JPG download behavior.

## 1.0.8 - 2025-07-01

- Refactored the original JavaScript into clearer application modules.
- Improved parameter handling and rendering flow.
- Removed the separate point-count UI and moved point count calculation into the renderer.

## 1.0.7 and earlier

- Initial Lissajous x Trochoid drawing tool.
- Basic parameter sliders.
- Color controls.
- SVG drawing.
- Image export.
- X sharing.
