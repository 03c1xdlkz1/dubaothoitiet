const fs = require('node:fs');
const path = require('node:path');

const size = 256;
const scale = size / 64;
const pixelBytes = size * size * 4;
const maskRowBytes = Math.ceil(size / 32) * 4;
const maskBytes = maskRowBytes * size;
const dib = Buffer.alloc(40 + pixelBytes + maskBytes);
dib.writeUInt32LE(40, 0);
dib.writeInt32LE(size, 4);
dib.writeInt32LE(size * 2, 8);
dib.writeUInt16LE(1, 12);
dib.writeUInt16LE(32, 14);
dib.writeUInt32LE(0, 16);
dib.writeUInt32LE(pixelBytes + maskBytes, 20);
const pixels = dib.subarray(40, 40 + pixelBytes);

function paint(x, y, color) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const row = size - 1 - y;
  const offset = (row * size + x) * 4;
  pixels[offset] = color[2];
  pixels[offset + 1] = color[1];
  pixels[offset + 2] = color[0];
  pixels[offset + 3] = 255;
}
function ellipse(cx, cy, rx, ry, color) {
  cx *= scale;
  cy *= scale;
  rx *= scale;
  ry *= scale;
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) paint(x, y, color);
    }
  }
}
function roundedBackground(x, y) {
  const radius = 15 * scale;
  const dx = x < radius ? radius - x : x >= size - radius ? x - (size - radius - 1) : 0;
  const dy = y < radius ? radius - y : y >= size - radius ? y - (size - radius - 1) : 0;
  if (dx && dy && dx * dx + dy * dy > radius * radius) return;
  const blend = Math.round(32 + (y / size) * 12);
  paint(x, y, [blend, blend + 12, blend + 25]);
}

for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) roundedBackground(x, y);
ellipse(42, 24, 13, 13, [255, 202, 111]);
ellipse(17, 39, 12, 12, [235, 244, 255]);
ellipse(28, 34, 15, 15, [242, 248, 255]);
ellipse(41, 39, 12, 11, [224, 237, 252]);
for (let baseX = 10; baseX < 49; baseX++) {
  const x = baseX * scale;
  const y = (42 + Math.floor(Math.sqrt(Math.max(0, 1 - ((baseX - 29) / 20) ** 2)) * 5)) * scale;
  for (let yy = y; yy < 49 * scale; yy++) paint(x, yy, [224, 237, 252]);
}
for (const baseX of [18, 30, 42]) {
  const x = baseX * scale;
  for (let i = 0; i < 6 * scale; i++) paint(x - 2 * scale + Math.floor(i / 2), 51 * scale + i, [112, 166, 242]);
}

const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
const entry = Buffer.alloc(16);
entry.writeUInt8(size === 256 ? 0 : size, 0);
entry.writeUInt8(size === 256 ? 0 : size, 1);
entry.writeUInt8(0, 2);
entry.writeUInt8(0, 3);
entry.writeUInt16LE(1, 4);
entry.writeUInt16LE(32, 6);
entry.writeUInt32LE(dib.length, 8);
entry.writeUInt32LE(22, 12);

const output = path.join(__dirname, '..', 'assets', 'icon.ico');
fs.writeFileSync(output, Buffer.concat([header, entry, dib]));
console.log(`Created ${output}`);
