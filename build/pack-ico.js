// Packs the rendered icon-*.png files into build/icon.ico (PNG-compressed
// entries, supported since Windows Vista). Run: node build/pack-ico.js
const fs = require('fs');
const path = require('path');

const SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256];
const entries = SIZES.map(s => ({
  size: s,
  data: fs.readFileSync(path.join(__dirname, `icon-${s}.png`)),
}));

const HEADER = 6, DIRENTRY = 16;
const header = Buffer.alloc(HEADER);
header.writeUInt16LE(0, 0);               // reserved
header.writeUInt16LE(1, 2);               // type: icon
header.writeUInt16LE(entries.length, 4);  // count

let offset = HEADER + DIRENTRY * entries.length;
const dirs = [], blobs = [];
for (const { size, data } of entries) {
  const dir = Buffer.alloc(DIRENTRY);
  dir.writeUInt8(size >= 256 ? 0 : size, 0);  // width  (0 = 256)
  dir.writeUInt8(size >= 256 ? 0 : size, 1);  // height (0 = 256)
  dir.writeUInt8(0, 2);                       // palette
  dir.writeUInt8(0, 3);                       // reserved
  dir.writeUInt16LE(1, 4);                    // color planes
  dir.writeUInt16LE(32, 6);                   // bits per pixel
  dir.writeUInt32LE(data.length, 8);          // blob size
  dir.writeUInt32LE(offset, 12);              // blob offset
  offset += data.length;
  dirs.push(dir);
  blobs.push(data);
}

const out = path.join(__dirname, 'icon.ico');
fs.writeFileSync(out, Buffer.concat([header, ...dirs, ...blobs]));
console.log(`wrote ${out} (${fs.statSync(out).size} bytes, ${entries.length} sizes)`);
