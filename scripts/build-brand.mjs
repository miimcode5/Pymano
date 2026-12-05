import fs from 'node:fs';
import sharp from 'sharp';

const { viewBox, width, height, paths } = JSON.parse(fs.readFileSync('/tmp/logo_paths.json', 'utf8'));
const d = paths.join(' ');
const variants = {
  'peymano-logo-master': '#F7F4F1',
  'peymano-logo-white': '#FFFFFF',
  'peymano-logo-dark': '#100F0E',
  'peymano-logo-orange': '#FF784D',
  'peymano-logo-coral': '#FFA06D',
};
const svg = (fill) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}" role="img" aria-label="PEYMANO">
  <title>پیمانو | PEYMANO</title>
  <path fill="${fill}" fill-rule="evenodd" d="${d}"/>
</svg>`;
for (const [name, fill] of Object.entries(variants)) {
  fs.writeFileSync(`public/brand/${name}.svg`, svg(fill));
}
// currentColor master for UI usage
fs.writeFileSync('public/brand/peymano-logo.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width}" height="${height}" role="img" aria-label="PEYMANO">
  <title>پیمانو | PEYMANO</title>
  <path fill="currentColor" fill-rule="evenodd" d="${d}"/>
</svg>`);
const png = async (size) => {
  const buf = await sharp(Buffer.from(svg('#FFFFFF')), { density: 600 }).resize(size, size, { fit: 'contain', background: { r: 16, g: 15, b: 14, alpha: 0 } }).png().toBuffer();
  return buf;
};
for (const size of [1024, 512, 192]) {
  fs.writeFileSync(`public/brand/peymano-logo-${size}.png`, await png(size));
}
fs.writeFileSync('public/favicon.svg', svg('#FF784D'));
fs.writeFileSync('public/brand/apple-touch-icon.png', await sharp(await png(512)).flatten({ background: '#100F0E' }).png().toBuffer());
const icon32 = await sharp(Buffer.from(svg('#FF784D')), { density: 600 }).resize(64, 64, { fit: 'contain', background: { r: 16, g: 15, b: 14, alpha: 1 } }).png().toBuffer();
fs.writeFileSync('public/favicon-32.png', await sharp(icon32).resize(32, 32).png().toBuffer());
fs.writeFileSync('public/icons/icon-192.png', await sharp(icon32).resize(192, 192).png().toBuffer());
fs.writeFileSync('public/icons/icon-512.png', await sharp(icon32).resize(512, 512).png().toBuffer());
console.log('brand assets:', fs.readdirSync('public/brand').join(', '));
