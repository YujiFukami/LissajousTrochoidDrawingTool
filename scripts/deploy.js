// dist/ を作り、Cloudflare Pages（mandala-extreme）へ上げる。
// git の管理下（とくに OneDrive の中）から wrangler pages deploy を動かすと、git の情報を読むところで止まることがあったため、
// dist/ を一時フォルダへ写してから、そこで wrangler を動かす。
const { execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.join(__dirname, '..');
const { version } = require('../package.json');

execSync('node scripts/build-dist.js', { cwd: root, stdio: 'inherit' });

const work = path.join(os.tmpdir(), 'mandala-extreme-deploy');
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });
fs.cpSync(path.join(root, 'dist'), path.join(work, 'dist'), { recursive: true });

execSync(`npx --yes wrangler@4 pages deploy dist --project-name mandala-extreme --branch main --commit-message "v${version}"`, {
    cwd: work,
    stdio: 'inherit',
    shell: true
});
