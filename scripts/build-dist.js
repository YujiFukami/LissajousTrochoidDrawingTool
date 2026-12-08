// Cloudflare Pages に載せる公開用のファイルだけを dist/ に集める（ビルドの処理は無い静的サイト）
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');

const PUBLIC_FILES = [
    'index.html',
    'Article.html',
    'Learning.html',
    'Version.html',
    'Guide.html',
    'en', // 英語版（/en/ と /en/Guide）
    'howto-video.js', // 遊び方動画（YouTube）のボタンと埋め込み。動画の URL はこのファイルに書く
    'script.js',
    'style.css',
    'favicon.svg',
    'app-icon.svg',
    'favicon.ico',
    'apple-touch-icon.png',
    'icon-192.png',
    'icon-512.png',
    'site.webmanifest',
    'og.png',
    'examples', // 作例の画像（フォルダごと写す）
    'vendor', // 動画の保存に使う部品（mp4-muxer 5.2.2、MIT。ライセンスの文も一緒に写す）
    'softex-celware.png',
    'robots.txt',
    'sitemap.xml',
    '_headers',
    '_redirects',
    'google-site-verification.txt' // Search Console の所有権の確認（HTML ファイル方式。_redirects で .html の名前から返す。消さない）
];

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);

for (const file of PUBLIC_FILES) {
    const from = path.join(root, file);
    if (!fs.existsSync(from)) {
        throw new Error(`公開用のファイルがありません: ${file}`);
    }
    if (fs.statSync(from).isDirectory()) {
        fs.cpSync(from, path.join(dist, file), { recursive: true });
    } else {
        fs.copyFileSync(from, path.join(dist, file));
    }
}

console.log(`dist/ に ${PUBLIC_FILES.length} 個のファイルを用意しました`);
