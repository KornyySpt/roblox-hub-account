// Gathers the download site and the parts of the app it shares into dist/site.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'dist', 'site');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'site'), out, { recursive: true });
fs.cpSync(path.join(root, 'src/renderer'), path.join(out, 'app'), { recursive: true, filter: (f) => !/(index\.html|app\.js|package\.json)$/.test(f) });
fs.cpSync(path.join(root, 'test/avatars'), path.join(out, 'avatars'), { recursive: true });
