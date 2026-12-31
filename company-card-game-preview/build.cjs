const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = __dirname;
const dist = path.join(root, 'dist');
const parts = fs.readdirSync(root)
  .filter((name) => /^deploy-part-\d+\.b64$/.test(name))
  .sort((a, b) => Number(a.match(/(\d+)/)[1]) - Number(b.match(/(\d+)/)[1]));
if (!parts.length) throw new Error('Deployment bundle parts are missing.');
const encoded = parts.map((name) => fs.readFileSync(path.join(root, name), 'utf8').trim()).join('');
const compressed = Buffer.from(encoded, 'base64');
const files = JSON.parse(zlib.brotliDecompressSync(compressed).toString('utf8'));
fs.rmSync(dist, { recursive: true, force: true });
for (const [relative, contents] of Object.entries(files)) {
  const target = path.resolve(dist, relative);
  if (!target.startsWith(dist + path.sep)) throw new Error(`Invalid bundle path: ${relative}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, contents, 'utf8');
}
console.log(`Built ${Object.keys(files).length} files from ${parts.length} bundle parts.`);
require('./card-3d-patch.cjs')(dist);
