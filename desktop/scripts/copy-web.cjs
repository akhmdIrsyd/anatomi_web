const fs = require('fs');
const path = require('path');

const src = path.resolve(__dirname, '..', '..', 'web', 'dist');
const dst = path.resolve(__dirname, '..', 'app-dist');

if (!fs.existsSync(src)) {
  console.error('web/dist not found! Run `npm run build` inside web/ first.');
  process.exit(1);
}

fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log('Copied web/dist -> desktop/app-dist');
