const { app, BrowserWindow, ipcMain, dialog, Menu, shell, screen, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

let mainWindow;
let readyToClose = false;
let closeTimer = null;
// build/screenshot.js drives the real app offscreen with a throwaway profile
const headless = !!process.env.SPECTER_HEADLESS;

// Ties the window to the installed shortcut so the Windows taskbar shows the
// right icon and pinning works.
app.setAppUserModelId('com.specter.haunted-editor');

const userDir      = () => app.getPath('userData');
const sessionFile  = () => path.join(userDir(), 'Session.specter-session');
const windowFile   = () => path.join(userDir(), 'Window.json');
const settingsFile = () => path.join(userDir(), 'Preferences.specter-settings');

const DEFAULT_SETTINGS = `// Specter preferences — saved changes apply immediately.
// Comments are allowed. Delete a line to fall back to its default.
{
  "font_face": "JetBrains Mono",
  "font_size": 14,
  "line_height": 24,

  // Indentation for new files. Opened files detect their own.
  "tab_size": 2,
  "translate_tabs_to_spaces": true,
  "detect_indentation": true,

  "word_wrap": false,
  "minimap": true,
  "highlight_line": true,
  "draw_white_space": "selection",   // "none" | "selection" | "all"
  "rulers": [],
  "scroll_past_end": false,
  "line_numbers": true,

  // Gutter markers for lines changed since the last save.
  "mini_diff": true,

  // Keep unsaved work and open tabs between sessions without asking.
  "hot_exit": true,
  "remember_open_files": true,

  // Single-click in the sidebar opens a transient preview tab.
  "preview_on_click": true,

  "trim_trailing_white_space_on_save": false,
  "ensure_newline_at_eof_on_save": false,
  "save_on_focus_lost": false,

  // Status-bar moods and the occasional drifting spirit.
  "spooky_ambience": true
}
`;

// ── paths from the command line ───────────────────────────────
// In dev:  argv = [electron, main.js, ...files]
// Packaged: argv = [Specter.exe, ...files]
function argPathsFrom(argv, sliceFrom) {
  return argv.slice(sliceFrom).filter(a => {
    if (a.startsWith('-') || a === '.') return false;
    try { return fs.statSync(a).isFile(); } catch { return false; }
  }).map(a => path.resolve(a));
}
let pendingStartupFiles = argPathsFrom(process.argv, app.isPackaged ? 1 : 2);

// ── file io ───────────────────────────────────────────────────

function readTextFile(filePath) {
  const buf = fs.readFileSync(filePath);
  let encoding = 'utf-8';
  let content;
  if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) {
    encoding = 'utf-8-bom';
    content = buf.subarray(3).toString('utf-8');
  } else if (buf[0] === 0xFF && buf[1] === 0xFE) {
    encoding = 'utf-16le';
    content = buf.subarray(2).toString('utf16le');
  } else {
    content = buf.toString('utf-8');
  }
  const crlf = (content.match(/\r\n/g) || []).length;
  const lf   = (content.match(/\n/g) || []).length - crlf;
  return { content, encoding, eol: crlf > lf ? 'CRLF' : 'LF' };
}

function writeTextFile(filePath, content, encoding) {
  let buf;
  if (encoding === 'utf-16le')       buf = Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from(content, 'utf16le')]);
  else if (encoding === 'utf-8-bom') buf = Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), Buffer.from(content, 'utf-8')]);
  else                               buf = Buffer.from(content, 'utf-8');
  fs.writeFileSync(filePath, buf);
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf-8')); } catch { return fallback; }
}

// ── folder walking (Goto Anything + Find in Files) ────────────

const IGNORED_DIRS = new Set(['.git', '.svn', '.hg', 'node_modules', '__pycache__', '.venv', 'venv', 'dist', '.next', '.cache', 'bin', 'obj']);
const BINARY_EXT = new Set(['png', 'jpg', 'jpeg', 'gif', 'ico', 'bmp', 'webp', 'pdf', 'zip', 'gz', '7z', 'rar', 'exe', 'dll', 'so', 'dylib', 'bin', 'woff', 'woff2', 'ttf', 'otf', 'mp3', 'mp4', 'wav', 'ogg', 'mov', 'pyc', 'class', 'jar', 'lock']);
const MAX_LISTED_FILES = 25000;

function walkFiles(root, onFile) {
  const stack = [root];
  let count = 0;
  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!IGNORED_DIRS.has(e.name)) stack.push(full);
      } else if (e.isFile()) {
        if (onFile(full) === false || ++count >= MAX_LISTED_FILES) return;
      }
    }
  }
}

function escapeRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function findInFiles({ root, query, regex, caseSensitive, wholeWord }) {
  let source = regex ? query : escapeRegExp(query);
  if (wholeWord) source = `\\b(?:${source})\\b`;
  const re = new RegExp(source, caseSensitive ? 'g' : 'gi');
  const results = [];
  let matchCount = 0, filesSearched = 0, truncated = false;
  walkFiles(root, file => {
    const ext = file.split('.').pop().toLowerCase();
    if (BINARY_EXT.has(ext)) return;
    let stat;
    try { stat = fs.statSync(file); } catch { return; }
    if (stat.size > 2 * 1024 * 1024) return;
    let text;
    try { text = fs.readFileSync(file, 'utf-8'); } catch { return; }
    if (text.includes('\u0000')) return;
    filesSearched++;
    const lines = text.split(/\r?\n/);
    const matches = [];
    for (let i = 0; i < lines.length; i++) {
      re.lastIndex = 0;
      const m = re.exec(lines[i]);
      if (m) matches.push({ line: i + 1, col: m.index + 1, len: Math.max(1, m[0].length), text: lines[i].slice(0, 400) });
    }
    if (matches.length) {
      results.push({ file, matches });
      matchCount += matches.length;
      if (matchCount >= 5000) { truncated = true; return false; }
    }
  });
  return { results, matchCount, filesSearched, truncated };
}

// ── watchers ──────────────────────────────────────────────────

const fileWatchers = new Map();
let folderWatcher = null;

function watchFile(filePath) {
  if (fileWatchers.has(filePath)) return;
  try {
    let timer = null;
    const w = fs.watch(filePath, () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('file-changed', filePath);
      }, 150);
    });
    w.on('error', () => unwatchFile(filePath));
    fileWatchers.set(filePath, w);
  } catch { /* file may not exist yet */ }
}

function unwatchFile(filePath) {
  const w = fileWatchers.get(filePath);
  if (w) { try { w.close(); } catch {} fileWatchers.delete(filePath); }
}

function watchFolder(dirPath) {
  if (folderWatcher) { try { folderWatcher.close(); } catch {} folderWatcher = null; }
  if (!dirPath) return;
  try {
    let timer = null;
    folderWatcher = fs.watch(dirPath, { recursive: true }, (_ev, rel) => {
      if (rel && rel.split(/[\\/]/).some(seg => IGNORED_DIRS.has(seg))) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('folder-changed');
      }, 300);
    });
    folderWatcher.on('error', () => { folderWatcher = null; });
  } catch { folderWatcher = null; }
}

// ── security ──────────────────────────────────────────────────
// The editor page is the only content Specter ever loads. It must never
// navigate away, open windows or webviews, or ask for device permissions,
// and IPC is only answered when it comes from that page.

const RENDERER_INDEX = path.join(__dirname, 'renderer', 'index.html');
const RENDERER_URL   = pathToFileURL(RENDERER_INDEX).href;

const isTrustedSender = e => {
  const frame = e.senderFrame;
  return !!frame && frame === mainWindow?.webContents.mainFrame && frame.url.split('#')[0] === RENDERER_URL;
};

// Wrap ipcMain so every channel checks its sender first.
const handle = (channel, fn) => ipcMain.handle(channel, (e, ...args) => {
  if (!isTrustedSender(e)) throw new Error('Untrusted IPC sender');
  return fn(e, ...args);
});
const listen = (channel, fn) => ipcMain.on(channel, (e, ...args) => {
  if (isTrustedSender(e)) fn(e, ...args);
});

// Web links (e.g. in Monaco hovers) open in the user's browser; nothing else does.
function openWebLink(url) {
  try {
    const u = new URL(url);
    if (u.protocol === 'https:' || u.protocol === 'http:') shell.openExternal(u.href);
  } catch { /* not a URL */ }
}

function lockDownContents(contents) {
  contents.setWindowOpenHandler(({ url }) => { openWebLink(url); return { action: 'deny' }; });
  contents.on('will-navigate', (e, url) => {
    if (url.split('#')[0] !== RENDERER_URL) { e.preventDefault(); openWebLink(url); }
  });
  contents.on('will-redirect', e => e.preventDefault());
  contents.on('will-attach-webview', e => e.preventDefault());
}

app.on('web-contents-created', (_e, contents) => lockDownContents(contents));

// Only these files may be handed to the default browser by "Open in Browser".
const BROWSER_SAFE_EXT = new Set(['.html', '.htm']);

// ── window ────────────────────────────────────────────────────

function createWindow() {
  const saved = readJson(windowFile(), {});
  // forget a position that is no longer on any connected display
  const onScreen = saved.x !== undefined && screen.getAllDisplays().some(d => {
    const a = d.workArea;
    return saved.x < a.x + a.width - 100 && saved.x + (saved.width || 0) > a.x + 100 &&
           saved.y >= a.y - 10 && saved.y < a.y + a.height - 100;
  });
  if (!onScreen) { delete saved.x; delete saved.y; }
  mainWindow = new BrowserWindow({
    width:  saved.width  || 1280,
    height: saved.height || 800,
    x: saved.x, y: saved.y,
    minWidth: 800,
    minHeight: 560,
    frame: false,
    show: false,
    backgroundColor: '#0A0B10',
    icon: path.join(__dirname, 'renderer', 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      webviewTag: false,
      spellcheck: false,
      offscreen: headless,
    },
  });
  if (saved.maximized) mainWindow.maximize();
  if (!headless) mainWindow.once('ready-to-show', () => mainWindow.show());

  lockDownContents(mainWindow.webContents);
  mainWindow.loadFile(RENDERER_INDEX);

  const sendWinState = () => {
    if (!mainWindow.isDestroyed()) mainWindow.webContents.send('win-state', {
      maximized: mainWindow.isMaximized(), fullscreen: mainWindow.isFullScreen(),
    });
  };
  ['maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen'].forEach(ev => mainWindow.on(ev, sendWinState));
  mainWindow.on('blur',  () => { if (!mainWindow.isDestroyed()) mainWindow.webContents.send('win-blur'); });

  // Hot exit: let the renderer stash the session (or ask about unsaved
  // work) before the window actually goes away.
  mainWindow.on('close', e => {
    if (!mainWindow.isFullScreen()) {
      const b = mainWindow.getNormalBounds();
      try { fs.writeFileSync(windowFile(), JSON.stringify({ ...b, maximized: mainWindow.isMaximized() })); } catch {}
    }
    if (readyToClose) return;
    e.preventDefault();
    mainWindow.webContents.send('before-close');
    // never trap the user if the renderer is wedged; a live renderer
    // acknowledges at once and may then take as long as its dialogs need
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => { readyToClose = true; if (!mainWindow.isDestroyed()) mainWindow.close(); }, 3000);
  });

  // The window is frameless, so this menu is never drawn; it only supplies
  // the devtools role. Every Specter command lives in the command palette and
  // the renderer's keymap.
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Developer', submenu: [{ role: 'toggleDevTools', accelerator: 'Ctrl+Alt+I' }] },
  ]));
}

// ── ipc ───────────────────────────────────────────────────────

handle('open-file-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'All Files', extensions: ['*'] },
      { name: 'Text', extensions: ['txt', 'md', 'log'] },
      { name: 'Web', extensions: ['html', 'htm', 'css', 'js', 'ts'] },
      { name: 'Data', extensions: ['json', 'xml', 'yaml', 'yml', 'toml'] },
      { name: 'Code', extensions: ['py', 'rb', 'go', 'rs', 'c', 'cpp', 'cs', 'java', 'php', 'sh', 'bat'] },
    ],
  });
  return result.canceled ? [] : result.filePaths;
});

handle('open-folder-dialog', async () => {
  const result = await dialog.showOpenDialog(mainWindow, { properties: ['openDirectory'] });
  return result.canceled ? null : result.filePaths[0];
});

handle('read-file', async (_e, filePath) => {
  try { return { ...readTextFile(filePath), error: null }; }
  catch (err) { return { content: null, error: err.message, missing: err.code === 'ENOENT' }; }
});

handle('write-file', async (_e, { filePath, content, encoding }) => {
  try { writeTextFile(filePath, content, encoding); return { error: null }; }
  catch (err) { return { error: err.message }; }
});

handle('save-dialog', async (_e, defaultPath) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultPath || 'untitled.txt',
    filters: [
      { name: 'All Files', extensions: ['*'] },
      { name: 'Text', extensions: ['txt'] },
      { name: 'HTML', extensions: ['html'] },
      { name: 'JavaScript', extensions: ['js'] },
      { name: 'CSS', extensions: ['css'] },
    ],
  });
  return result.canceled ? null : result.filePath;
});

handle('read-dir', async (_e, dirPath) => {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    return entries
      .map(e => ({ name: e.name, isDirectory: e.isDirectory(), path: path.join(dirPath, e.name) }))
      .sort((a, b) => {
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
        return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
      });
  } catch { return []; }
});

handle('list-files', async (_e, root) => {
  const files = [];
  walkFiles(root, f => { files.push(path.relative(root, f)); });
  return files;
});

handle('find-in-files', async (_e, opts) => {
  try { return { ...findInFiles(opts), error: null }; }
  catch (err) { return { error: err.message }; }
});

handle('fs-new-file', async (_e, filePath) => {
  try {
    if (fs.existsSync(filePath)) return { error: 'A file with that name already exists.' };
    fs.writeFileSync(filePath, '', { flag: 'wx' }); return { error: null };
  } catch (err) { return { error: err.message }; }
});
handle('fs-new-folder', async (_e, dirPath) => {
  try { fs.mkdirSync(dirPath); return { error: null }; }
  catch (err) { return { error: err.message }; }
});
handle('fs-rename', async (_e, { from, to }) => {
  try {
    if (fs.existsSync(to)) return { error: 'Something already lives at that path.' };
    fs.renameSync(from, to); return { error: null };
  } catch (err) { return { error: err.message }; }
});
handle('fs-trash', async (_e, p) => {
  try { await shell.trashItem(p); return { error: null }; }
  catch (err) { return { error: err.message }; }
});
handle('fs-exists', async (_e, p) => fs.existsSync(p));
listen('reveal', (_e, p) => shell.showItemInFolder(p));
listen('open-in-browser', (_e, p) => {
  // shell.openExternal on a file URL *runs* executables, so only plain
  // web pages that exist on disk are allowed through.
  if (typeof p !== 'string' || !BROWSER_SAFE_EXT.has(path.extname(p).toLowerCase())) return;
  try { if (!fs.statSync(p).isFile()) return; } catch { return; }
  shell.openExternal(pathToFileURL(p).href);
});

listen('watch-file',   (_e, p) => watchFile(p));
listen('unwatch-file', (_e, p) => unwatchFile(p));
listen('watch-folder', (_e, p) => watchFolder(p));

handle('session-load', async () => readJson(sessionFile(), null));
handle('session-save', async (_e, session) => {
  try {
    const tmp = sessionFile() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(session));
    fs.renameSync(tmp, sessionFile());
    return { error: null };
  } catch (err) { return { error: err.message }; }
});

handle('settings-load', async () => {
  const file = settingsFile();
  try {
    if (!fs.existsSync(file)) fs.writeFileSync(file, DEFAULT_SETTINGS);
    return { path: file, text: fs.readFileSync(file, 'utf-8') };
  } catch { return { path: file, text: DEFAULT_SETTINGS }; }
});

handle('startup-files', async () => {
  const files = pendingStartupFiles;
  pendingStartupFiles = [];
  return files;
});

listen('win-minimize', () => mainWindow.minimize());
listen('win-maximize', () => mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize());
listen('win-close',    () => mainWindow.close());
listen('win-fullscreen', (_e, on) => mainWindow.setFullScreen(on === undefined ? !mainWindow.isFullScreen() : !!on));
listen('close-ack', () => clearTimeout(closeTimer));
listen('close-ready', () => {
  readyToClose = true;
  for (const p of [...fileWatchers.keys()]) unwatchFile(p);
  watchFolder(null);
  mainWindow.close();
});

// Single instance: opening a file from Explorer while Specter is running
// opens a tab in the existing window instead of a second copy of the app.
if (!headless && !app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
    const files = argPathsFrom(argv, 1);
    if (files.length) mainWindow.webContents.send('open-paths', files);
  });

  app.whenReady().then(() => {
    // An editor needs no camera, microphone, notifications, geolocation…
    session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    createWindow();
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
}
