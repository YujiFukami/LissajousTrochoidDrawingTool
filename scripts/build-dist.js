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
    fs.copyFileSync(from, path.join(dist, file));
}

console.log(`dist/ に ${PUBLIC_FILES.length} 個のファイルを用意しました`);
