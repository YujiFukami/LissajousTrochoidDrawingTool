const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// 静的ファイルの配信設定
app.use(express.static(path.join(__dirname)));

// メインページのルート
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'Top.html'));
});

// Top.htmlへの直接アクセス
app.get('/Top', (req, res) => {
    res.sendFile(path.join(__dirname, 'Top.html'));
});

// APIエンドポイント（将来の拡張用）
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        version: '1.0.7',
        timestamp: new Date().toISOString()
    });
});

// 404エラーハンドリング
app.use((req, res) => {
    res.status(404).send(`
        <h1>404 - ページが見つかりません</h1>
        <p><a href="/">メインページに戻る</a></p>
    `);
});

// エラーハンドリング
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('サーバーエラーが発生しました');
});

// サーバー起動
app.listen(PORT, () => {
    console.log(`🎨 曼荼羅エクストリーム(仮名) サーバーが起動しました`);
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log(`⚡ 環境: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;