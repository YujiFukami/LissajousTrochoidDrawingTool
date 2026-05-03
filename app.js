const fs = require('fs');
const http = require('http');
const path = require('path');
const { version, name } = require('./package.json');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.ico': 'image/x-icon'
};

function send(res, statusCode, body, contentType = 'text/html; charset=utf-8') {
    res.writeHead(statusCode, { 'Content-Type': contentType });
    res.end(body);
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

function resolvePublicPath(urlPath) {
    const pathname = urlPath.split('?')[0];
    const normalizedPath = pathname === '/' || pathname === '/Top' ? '/Top.html' : pathname;
    const decodedPath = decodeURIComponent(normalizedPath);
    const safePath = path.normalize(decodedPath).replace(/^(\.\.[/\\])+/, '');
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
