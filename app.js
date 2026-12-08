const fs = require('fs');
const http = require('http');
const path = require('path');
const { version, name } = require('./package.json');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

// 正式な公開先（v1.4.0 から Cloudflare Pages）。
// Render など旧アドレスに来たアクセスは、パスとクエリを引き継いでここへ 301 転送する。
const CANONICAL_ORIGIN = 'https://mandala.softex-celware.com';
const LEGACY_HOST_PATTERN = /\.onrender\.com$/i;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
    '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function send(res, statusCode, body, contentType = 'text/html; charset=utf-8') {
    res.writeHead(statusCode, { 'Content-Type': contentType });
    res.end(body);
}

// 旧 URL を正式な URL の形に直す（/Top・/Top.html → /、/Article.html → /Article）
function toCanonicalPath(pathname) {
    if (pathname === '/Top' || pathname === '/Top.html' || pathname === '/index.html') {
        return '/';
    }
    return pathname.replace(/\.html$/i, '');
}

function redirectToCanonical(req, res) {
    const requestUrl = new URL(req.url, 'http://localhost');
    // 転送先のドメインは固定し、パスとクエリだけ差し替える（"//evil.com" のようなパスで外へ飛ばさない）
    const target = new URL(CANONICAL_ORIGIN);
    target.pathname = toCanonicalPath(requestUrl.pathname);
    target.search = requestUrl.search;
    res.writeHead(301, { Location: target.toString(), 'Cache-Control': 'public, max-age=86400' });
    res.end();
}

function sendFile(res, filePath) {
    fs.readFile(filePath, (error, data) => {
        if (error) {
            send(res, 404, '<h1>404 - ページが見つかりません</h1><p><a href="/">メインページに戻る</a></p>');
            return;
        }

        const ext = path.extname(filePath).toLowerCase();
        send(res, 200, data, MIME_TYPES[ext] || 'application/octet-stream');
    });
}

// ローカル確認用：Cloudflare Pages と同じく / → index.html、/Article → Article.html で返す
function resolvePublicPath(urlPath) {
    const pathname = decodeURIComponent(urlPath.split('?')[0]);
    let normalizedPath = toCanonicalPath(pathname);
    if (normalizedPath.endsWith('/')) {
        // / → index.html、/en/ → en/index.html（英語版）
        normalizedPath += 'index.html';
    } else if (!path.extname(normalizedPath)) {
        normalizedPath += '.html';
    }

    const safePath = path.normalize(normalizedPath).replace(/^(\.\.[/\\])+/, '');
    const filePath = path.join(PUBLIC_DIR, safePath);

    if (!filePath.startsWith(PUBLIC_DIR)) {
        return null;
    }

    return filePath;
}

const server = http.createServer((req, res) => {
    if (req.url === '/api/health') {
        send(res, 200, JSON.stringify({
            status: 'OK',
            name,
            version,
            timestamp: new Date().toISOString()
        }), 'application/json; charset=utf-8');
        return;
    }

    const host = (req.headers.host || '').split(':')[0];
    if (LEGACY_HOST_PATTERN.test(host)) {
        redirectToCanonical(req, res);
        return;
    }

    const filePath = resolvePublicPath(req.url);
    if (!filePath) {
        send(res, 403, '<h1>403 - Forbidden</h1>');
        return;
    }

    sendFile(res, filePath);
});

server.listen(PORT, () => {
    console.log('Mandala Extreme server started');
    console.log(`URL: http://localhost:${PORT}`);
    console.log(`Version: ${version}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = server;
