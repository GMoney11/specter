// Renders build/icon.svg to transparent PNGs at every icon size, using an
// offscreen BrowserWindow so no window flashes on screen.
// Run: npx electron build/render-icon.js
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.disableHardwareAcceleration();

const SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256];
const svg = fs.readFileSync(path.join(__dirname, 'icon.svg'), 'utf-8');

function pageFor(size) {
  const scaled = svg
    .replace(/width="512"/, `width="${size}"`)
    .replace(/height="512"/, `height="${size}"`);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;padding:0;background:transparent;overflow:hidden}
    svg{display:block}
  </style></head><body>${scaled}</body></html>`;
  const file = path.join(__dirname, `_render-${size}.html`);
  fs.writeFileSync(file, html);
  return file;
}

async function renderSize(win, size) {
  win.setContentSize(size, size);
  const file = pageFor(size);
  await win.loadFile(file);
  await new Promise(r => setTimeout(r, 400));
  const image = await win.webContents.capturePage();
  if (image.isEmpty()) throw new Error(`capture came back empty at ${size}px`);
  const png = image.toPNG();
  const out = path.join(__dirname, `icon-${size}.png`);
  fs.writeFileSync(out, png);
  const { width, height } = image.getSize();
  fs.unlinkSync(file);
  console.log(`rendered ${out} (${width}x${height}, ${png.length} bytes)`);
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 256,
    height: 256,
    show: false,
    frame: false,
    transparent: true,
    useContentSize: true,
    webPreferences: { offscreen: true },
  });
  try {
    for (const s of SIZES) await renderSize(win, s);
    console.log('done');
    app.exit(0);
  } catch (err) {
    console.error(err);
    app.exit(1);
  }
});
