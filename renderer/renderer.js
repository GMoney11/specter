// ── SPECTER renderer ─────────────────────────────────────────

const LANG_MAP = {
  js:'javascript', mjs:'javascript', cjs:'javascript',
  ts:'typescript', tsx:'typescript', jsx:'javascript',
  html:'html', htm:'html', css:'css', scss:'scss', less:'less',
  json:'json', jsonc:'json', xml:'xml', svg:'xml',
  py:'python', rb:'ruby', go:'go', rs:'rust',
  c:'c', cpp:'cpp', cc:'cpp', h:'cpp', hpp:'cpp',
  cs:'csharp', java:'java', php:'php', swift:'swift', kt:'kotlin',
  sh:'shell', bash:'shell', zsh:'shell', bat:'bat', cmd:'bat', ps1:'powershell',
  sql:'sql', md:'markdown', yaml:'yaml', yml:'yaml', toml:'ini', ini:'ini',
  lua:'lua', r:'r', dockerfile:'dockerfile',
  txt:'plaintext', log:'plaintext',
};

const LANG_LABELS = {
  javascript:'JavaScript', typescript:'TypeScript', html:'HTML', css:'CSS',
  scss:'SCSS', less:'Less', json:'JSON', xml:'XML', python:'Python', ruby:'Ruby',
  go:'Go', rust:'Rust', c:'C', cpp:'C++', csharp:'C#', java:'Java', kotlin:'Kotlin',
  swift:'Swift', php:'PHP', shell:'Shell', bat:'Batch', powershell:'PowerShell',
  sql:'SQL', markdown:'Markdown', yaml:'YAML', ini:'INI', lua:'Lua', r:'R',
  dockerfile:'Dockerfile', plaintext:'Plain Text', 'specter-find-results':'Find Results',
};

// Wraith Glass marks files with a small dot tinted by language.
const LANG_DOTS = {
  js:'#F2D77E', mjs:'#F2D77E', cjs:'#F2D77E', jsx:'#F2D77E',
  ts:'#8FB8F2', tsx:'#8FB8F2',
  html:'#F2A98F', htm:'#F2A98F', css:'#B8B2FF', scss:'#E7A8FF', less:'#B8B2FF',
  json:'#F2C6A0', jsonc:'#F2C6A0', xml:'#F2C6A0', yaml:'#F2C6A0', yml:'#F2C6A0', toml:'#F2C6A0', ini:'#F2C6A0',
  md:'#ECEAF6', txt:'#8E8BA6', log:'#8E8BA6',
  py:'#8FE3CF', rb:'#F2A0B4', go:'#8FE3CF', rs:'#F2A98F', c:'#8FB8F2', cpp:'#8FB8F2', h:'#8FB8F2', hpp:'#8FB8F2',
  cs:'#B8B2FF', java:'#F2A98F', kt:'#E7A8FF', swift:'#F2A98F', php:'#B8B2FF', lua:'#8FB8F2',
  sh:'#8FE3CF', bash:'#8FE3CF', bat:'#8FE3CF', cmd:'#8FE3CF', ps1:'#8FB8F2', sql:'#F2C6A0',
  png:'#E7A8FF', jpg:'#E7A8FF', jpeg:'#E7A8FF', gif:'#E7A8FF', svg:'#E7A8FF', ico:'#E7A8FF',
};

const MOODS = [
  '👻 The void is ready...',
  '🕷 Threads of code woven in darkness...',
  '☠ The crypt awaits your keystrokes...',
  '🦇 Bats circle in the syntax tree...',
  '🕯 By candlelight we craft our spells...',
  '🌙 The moon watches your work...',
  '🔮 The crystal ball sees no bugs...',
  '⚗️ The cauldron of code bubbles...',
  '🕸 Cobwebs form between unused functions...',
  '💀 Another function rises from the dead...',
  '🧛 Your code lives... lives... LIVES!',
  '🌑 Darkness compiles. Darkness runs.',
];

const SAVE_MOODS = [
  '💾 Sealed in the grimoire.',
  '📜 Inscribed upon the parchment.',
  '🕯 The spell is cast and saved.',
  '⚱️ Preserved in the crypt forever.',
  '☽ Written by moonlight.',
];

const ENCODING_LABELS = { 'utf-8': 'UTF-8', 'utf-8-bom': 'UTF-8 with BOM', 'utf-16le': 'UTF-16 LE' };

// ── helpers ──────────────────────────────────────────────────

const basename = p => p.split(/[\\/]/).pop();
const dirname  = p => p.replace(/[\\/][^\\/]*$/, '');
const joinPath = (dir, name) => dir.replace(/[\\/]+$/, '') + '\\' + name;

function langFromPath(p) {
  if (!p) return 'plaintext';
  const name = basename(p).toLowerCase();
  if (name === 'dockerfile') return 'dockerfile';
  const ext = name.includes('.') ? name.split('.').pop() : '';
  return LANG_MAP[ext] || 'plaintext';
}

// Returns the language colour for a file ('dir' for folders). The quick
// panel and tabs turn it into a dot with dotEl()/dotHtml().
function iconFromName(name, isDir) {
  if (isDir) return 'dir';
  const ext = name.split('.').pop().toLowerCase();
  return LANG_DOTS[ext] || '#6E6B88';
}

function dotHtml(icon) {
  if (icon === 'dir') return '<span class="dot dot-dir"></span>';
  const c = /^#[0-9a-f]{3,8}$/i.test(icon) ? icon : '#6E6B88';
  return `<span class="dot" style="--c:${c}"></span>`;
}

function dotEl(icon) {
  const t = document.createElement('template');
  t.innerHTML = dotHtml(icon);
  return t.content.firstChild;
}

const SVG_CHEVRON = '<svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><path d="M2.5 1l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SVG_FOLDER  = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
const SVG_FILE    = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
const SVG_SEARCH  = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.5" y2="16.5"/></svg>';

const langLabel = lang => LANG_LABELS[lang] || lang;

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function displayPath(p) {
  if (state.folder && p.toLowerCase().startsWith(state.folder.toLowerCase() + '\\')) {
    return p.slice(state.folder.length + 1);
  }
  return p;
}

// ── settings ──────────────────────────────────────────────────

const DEFAULT_SETTINGS = {
  font_face: 'JetBrains Mono', font_size: 14, line_height: 24,
  tab_size: 2, translate_tabs_to_spaces: true, detect_indentation: true,
  word_wrap: false, minimap: true, highlight_line: true, draw_white_space: 'selection',
  rulers: [], scroll_past_end: false, line_numbers: true, mini_diff: true,
  hot_exit: true, remember_open_files: true, preview_on_click: true,
  trim_trailing_white_space_on_save: false, ensure_newline_at_eof_on_save: false,
  save_on_focus_lost: false, spooky_ambience: true,
};

let settings = { ...DEFAULT_SETTINGS };
let settingsPath = null;

// JSON with // and /* */ comments and trailing commas, like Sublime's files.
function parseLooseJson(text) {
  let out = '', inStr = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      out += c;
      if (c === '\\') { out += text[++i] || ''; continue; }
      if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; out += c; continue; }
    if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') i++; out += '\n'; continue; }
    if (c === '/' && text[i + 1] === '*') { i = text.indexOf('*/', i + 2); if (i < 0) break; i++; continue; }
    out += c;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
}

async function loadSettings(quiet = true) {
  const { path, text } = await window.api.loadSettings();
  settingsPath = path;
  try {
    settings = { ...DEFAULT_SETTINGS, ...parseLooseJson(text) };
    if (!quiet) setMood('⚙ Preferences absorbed into the ether.', true);
  } catch (err) {
    setMood('⚠ Preferences are cursed: ' + err.message, true);
  }
  applySettings();
}

function applySettings() {
  if (!editor) return;
  const df = document.body.classList.contains('distraction-free');
  editor.updateOptions({
    fontFamily: `'${settings.font_face}', 'JetBrains Mono', 'Consolas', monospace`,
    fontSize: settings.font_size + state.fontDelta,
    lineHeight: Math.round(settings.line_height * (settings.font_size + state.fontDelta) / settings.font_size),
    wordWrap: settings.word_wrap ? 'on' : 'off',
    minimap: { enabled: settings.minimap && !df },
    renderLineHighlight: settings.highlight_line ? 'all' : 'gutter',
    renderWhitespace: settings.draw_white_space,
    rulers: settings.rulers,
    scrollBeyondLastLine: settings.scroll_past_end,
    lineNumbers: settings.line_numbers && !df ? 'on' : 'off',
  });
  for (const tab of tabs) {
    if (!settings.mini_diff) clearMiniDiff(tab); else scheduleMiniDiff(tab, 0);
  }
  document.body.classList.toggle('no-ambience', !settings.spooky_ambience);
  updateStatus();
}

// ── state ─────────────────────────────────────────────────────

let monacoRef = null;
let editor    = null;
let tabs      = [];
let activeId  = null;
let tabSeq    = 0;

const state = {
  folder: null,
  folderFiles: null,          // relative paths, lazily listed
  expanded: new Set(),        // expanded tree directories
  mru: [],                    // tab ids, most recent first
  closed: [],                 // reopen-closed-tab stack
  recentFiles: [],
  recentFolders: [],
  clipboard: [],              // paste-from-history ring
  fontDelta: 0,
  sidebarWidth: 230,
  fif: { regex: false, caseSensitive: false, wholeWord: false },
  restoring: false,
};

const activeTab = () => tabs.find(t => t.id === activeId) || null;

// ── tab model ─────────────────────────────────────────────────
// A tab is dirty when its model's alternative version differs from the one
// recorded at the last save, so undoing back to the saved text cleans it.

const isDirty = tab => tab.kind === 'file' &&
  (tab.deleted || tab.model.getAlternativeVersionId() !== tab.savedVersion);

function newModel(id, name, content, lang) {
  const uri = monacoRef.Uri.parse(`specter://${id}/${encodeURIComponent(name)}`);
  return monacoRef.editor.createModel(content, lang, uri);
}

function setModelText(model, text) {
  model.pushEditOperations([], [{ range: model.getFullModelRange(), text }], () => null);
}

function createTab({ filePath = null, savedText = '', content = null, encoding = 'utf-8', eol = 'CRLF',
                     preview = false, activate = true, lang = null, kind = 'file', name = null } = {}) {
  const id   = `t${++tabSeq}`;
  name = name || (filePath ? basename(filePath) : 'untitled');
  lang = lang || langFromPath(filePath);
  const model = newModel(id, name, savedText, lang);
  model.setEOL(eol === 'LF' ? monacoRef.editor.EndOfLineSequence.LF : monacoRef.editor.EndOfLineSequence.CRLF);
  model.updateOptions({ tabSize: settings.tab_size, insertSpaces: settings.translate_tabs_to_spaces });
  if (filePath && settings.detect_indentation) model.detectIndentation(settings.translate_tabs_to_spaces, settings.tab_size);

  const tab = {
    id, kind, name, filePath, lang, model, encoding, preview,
    savedText, savedVersion: model.getAlternativeVersionId(),
    viewState: null, deleted: false, wasDirty: false,
    diffDecos: [], hunks: [], bookmarkDecos: [], diffTimer: null,
  };
  if (content !== null && content !== savedText) setModelText(model, content);

  model.onDidChangeContent(() => onModelChanged(tab));

  // only one preview tab at a time; it sits where it was opened
  if (preview) {
    const old = tabs.find(t => t.preview);
    if (old) {
      const idx = tabs.indexOf(old);
      disposeTab(old);
      tabs.splice(idx, 0, tab);
    } else tabs.push(tab);
  } else {
    const act = activeTab();
    const idx = act ? tabs.indexOf(act) + 1 : tabs.length;
    tabs.splice(idx, 0, tab);
  }

  if (filePath && kind === 'file') {
    window.api.watchFile(filePath);
    if (!state.restoring) rememberRecent('file', filePath);
  }
  if (activate) switchTab(id);
  renderTabs();
  syncVisible();
  scheduleMiniDiff(tab, 0);
  scheduleSessionSave();
  return tab;
}

function onModelChanged(tab) {
  if (tab.preview) { tab.preview = false; renderTabs(); }
  const dirty = isDirty(tab);
  if (dirty !== tab.wasDirty) { tab.wasDirty = dirty; renderTabs(); updateTitle(); }
  scheduleMiniDiff(tab);
  scheduleSessionSave();
}

function disposeTab(tab) {
  if (tab.filePath && tab.kind === 'file' && !tabs.some(t => t !== tab && t.filePath === tab.filePath)) {
    window.api.unwatchFile(tab.filePath);
  }
  clearTimeout(tab.diffTimer);
  tab.model.dispose();
  tabs.splice(tabs.indexOf(tab), 1);
  state.mru = state.mru.filter(id => id !== tab.id);
}

function switchTab(id, { noMru = false, focus = true } = {}) {
  const prev = activeTab();
  if (prev && prev.id !== id && editor.getModel() === prev.model) prev.viewState = editor.saveViewState();
  activeId = id;
  const tab = activeTab();
  if (tab && editor) {
    editor.setModel(tab.model);
    if (tab.viewState) editor.restoreViewState(tab.viewState);
    editor.updateOptions({ readOnly: tab.kind === 'results' });
    if (focus) editor.focus();
  }
  if (!noMru) touchMru(id);
  renderTabs();
  updateStatus();
  updateTitle();
  highlightTreeActive();
  scheduleSessionSave();
}

function touchMru(id) {
  state.mru = [id, ...state.mru.filter(x => x !== id)];
}

async function closeTab(id, { force = false } = {}) {
  const tab = tabs.find(t => t.id === id);
  if (!tab) return true;
  if (!force && isDirty(tab)) {
    switchTab(tab.id);
    const { value } = await showDialog({
      title: 'Unsaved changes',
      message: `"${tab.name}" has changes that will vanish into the void.`,
      buttons: [
        { label: 'Cancel', value: 'cancel' },
        { label: "Don't Save", value: 'discard', kind: 'danger' },
        { label: 'Save', value: 'save', kind: 'primary' },
      ],
    });
    if (!value || value === 'cancel') return false;
    if (value === 'save' && !(await saveTab(tab))) return false;
  }
  if (tab.filePath && tab.kind === 'file' && !tab.preview) {
    state.closed.push({ filePath: tab.filePath, viewState: tab.id === activeId ? editor.saveViewState() : tab.viewState });
    if (state.closed.length > 30) state.closed.shift();
  }
  const idx = tabs.indexOf(tab);
  const wasActive = activeId === id;
  disposeTab(tab);
  if (wasActive) {
    // like Sublime: fall back to the most recently used tab
    const next = state.mru.find(mid => tabs.some(t => t.id === mid)) || (tabs[Math.max(0, idx - 1)] || {}).id;
    if (next) switchTab(next);
    else { activeId = null; editor.setModel(null); updateStatus(); updateTitle(); }
  }
  renderTabs();
  syncVisible();
  scheduleSessionSave();
  return true;
}

async function closeTabs(list) {
  for (const t of list) if (!(await closeTab(t.id))) return false;
  return true;
}

function reopenClosedTab() {
  while (state.closed.length) {
    const c = state.closed.pop();
    if (tabs.some(t => t.filePath === c.filePath)) continue;
    openPath(c.filePath, { viewState: c.viewState });
    return;
  }
}

// Tab titles: duplicate base names get their parent folder appended.
function tabTitles() {
  const counts = {};
  for (const t of tabs) counts[t.name.toLowerCase()] = (counts[t.name.toLowerCase()] || 0) + 1;
  const titles = {};
  for (const t of tabs) {
    titles[t.id] = counts[t.name.toLowerCase()] > 1 && t.filePath
      ? { name: t.name, suffix: basename(dirname(t.filePath)) }
      : { name: t.name, suffix: '' };
  }
  return titles;
}

let dragTabId = null;

function renderTabs() {
  const container = $('tabs');
  container.innerHTML = '';
  const titles = tabTitles();
  for (const tab of tabs) {
    const el = document.createElement('div');
    el.className = 'tab' + (tab.id === activeId ? ' active' : '') + (isDirty(tab) ? ' dirty' : '') +
                   (tab.preview ? ' preview' : '') + (tab.deleted ? ' deleted' : '');
    el.setAttribute('role', 'tab');
    el.setAttribute('aria-selected', tab.id === activeId);
    el.draggable = true;
    el.dataset.id = tab.id;
    if (!tab.rendered) { el.classList.add('tab-new'); tab.rendered = true; }

    const icon = document.createElement('span');
    icon.className = 'tab-icon';
    if (tab.kind === 'results') icon.innerHTML = SVG_SEARCH;
    else icon.appendChild(dotEl(iconFromName(tab.name, false)));

    const name = document.createElement('span');
    name.className = 'tab-name';
    name.textContent = titles[tab.id].name;
    if (titles[tab.id].suffix) {
      const sfx = document.createElement('span');
      sfx.className = 'tab-suffix';
      sfx.textContent = ' — ' + titles[tab.id].suffix;
      name.appendChild(sfx);
    }
    el.title = tab.filePath || tab.name;

    const x = document.createElement('button');
    x.className = 'tab-x';
    x.innerHTML = '&#10005;';
    x.title = 'Close (Ctrl+W)';
    x.setAttribute('aria-label', `Close ${tab.name}`);
    x.addEventListener('click', e => { e.stopPropagation(); closeTab(tab.id); });

    el.append(icon, name, x);
    el.addEventListener('mousedown', e => {
      if (e.button === 1) { e.preventDefault(); closeTab(tab.id); }
    });
    el.addEventListener('click', () => switchTab(tab.id));
    el.addEventListener('dblclick', () => { if (tab.preview) { tab.preview = false; renderTabs(); } });
    el.addEventListener('contextmenu', e => { e.preventDefault(); tabContextMenu(tab, e.clientX, e.clientY); });

    el.addEventListener('dragstart', e => { dragTabId = tab.id; e.dataTransfer.effectAllowed = 'move'; el.classList.add('dragging'); });
    el.addEventListener('dragend',   () => { dragTabId = null; el.classList.remove('dragging'); });
    el.addEventListener('dragover', e => {
      if (!dragTabId) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      el.classList.toggle('drop-before', e.clientX < r.left + r.width / 2);
      el.classList.toggle('drop-after',  e.clientX >= r.left + r.width / 2);
    });
    el.addEventListener('dragleave', () => el.classList.remove('drop-before', 'drop-after'));
    el.addEventListener('drop', e => {
      if (!dragTabId) return;
      e.preventDefault(); e.stopPropagation();
      const after = el.classList.contains('drop-after');
      el.classList.remove('drop-before', 'drop-after');
      const moving = tabs.find(t => t.id === dragTabId);
      if (!moving || moving === tab) return;
      tabs.splice(tabs.indexOf(moving), 1);
      tabs.splice(tabs.indexOf(tab) + (after ? 1 : 0), 0, moving);
      renderTabs();
      scheduleSessionSave();
    });

    container.appendChild(el);
  }
  const act = container.querySelector('.tab.active');
  if (act) act.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function tabContextMenu(tab, x, y) {
  const idx = tabs.indexOf(tab);
  const hasPath = !!tab.filePath && tab.kind === 'file';
  showContextMenu(x, y, [
    { label: 'Close Tab', hint: 'Ctrl+W', run: () => closeTab(tab.id) },
    { label: 'Close Other Tabs', disabled: tabs.length < 2, run: () => closeTabs(tabs.filter(t => t !== tab)) },
    { label: 'Close Tabs to the Right', disabled: idx === tabs.length - 1, run: () => closeTabs(tabs.slice(idx + 1)) },
    { label: 'Close Unmodified Tabs', run: () => closeTabs(tabs.filter(t => !isDirty(t))) },
    { label: 'Close Tabs With Deleted Files', disabled: !tabs.some(t => t.deleted), run: () => closeTabs(tabs.filter(t => t.deleted)) },
    '-',
    { label: 'Copy Path', disabled: !hasPath, run: () => copyText(tab.filePath, 'Path copied.') },
    { label: 'Reveal in Side Bar', disabled: !hasPath || !state.folder, run: () => revealInSidebar(tab.filePath) },
    { label: 'Open Containing Folder…', disabled: !hasPath, run: () => window.api.reveal(tab.filePath) },
    '-',
    { label: 'New File', hint: 'Ctrl+N', run: () => newUntitled() },
    { label: 'Reopen Closed Tab', hint: 'Ctrl+Shift+T', disabled: !state.closed.length, run: reopenClosedTab },
  ]);
}

function syncVisible() {
  const hasTab = tabs.length > 0;
  document.body.classList.toggle('has-tab', hasTab);
  if (hasTab) HeroGhost.stop(); else HeroGhost.start();
  $('tabbar').style.display      = hasTab ? 'flex'  : 'none';
  $('monaco-wrap').style.display = hasTab ? 'block' : 'none';
  $('welcome').classList.toggle('show', !hasTab);
  if (!hasTab) renderRecent();
}

function newUntitled() { createTab(); }

// ── opening & saving ──────────────────────────────────────────

async function openPath(filePath, { preview = false, line = null, col = 1, viewState = null, focus = true, length = 0, noMru = false } = {}) {
  const existing = tabs.find(t => t.filePath && t.filePath.toLowerCase() === filePath.toLowerCase() && t.kind === 'file');
  let tab = existing;
  if (existing) {
    if (!preview && existing.preview) { existing.preview = false; renderTabs(); }
    switchTab(existing.id, { focus, noMru });
  } else {
    const r = await window.api.readFile(filePath);
    if (r.error) {
      if (/EISDIR/.test(r.error)) { openFolder(filePath); return null; }
      setMood('⚠ ' + r.error, true);
      return null;
    }
    // a lone pristine untitled tab gets replaced, as before
    const lone = tabs.length === 1 && !tabs[0].filePath && tabs[0].kind === 'file' && !isDirty(tabs[0]) && tabs[0].model.getValueLength() === 0;
    if (lone) disposeTab(tabs[0]);
    tab = createTab({ filePath, savedText: r.content, encoding: r.encoding, eol: r.eol, preview, activate: false });
    switchTab(tab.id, { focus, noMru });
  }
  if (viewState) editor.restoreViewState(viewState);
  if (line) {
    const pos = { lineNumber: line, column: col };
    editor.setSelection(new monacoRef.Selection(line, col, line, col + length));
    editor.revealPositionInCenterIfOutsideViewport(pos);
  }
  return tab;
}

function rememberRecent(kind, p) {
  const key = kind === 'file' ? 'recentFiles' : 'recentFolders';
  state[key] = [p, ...state[key].filter(x => x.toLowerCase() !== p.toLowerCase())].slice(0, 12);
}

async function promptOpenFile() {
  const paths = await window.api.openFileDialog();
  for (const p of paths) await openPath(p);
}

async function promptOpenFolder() {
  const p = await window.api.openFolderDialog();
  if (p) openFolder(p);
}

function prepareForSave(tab) {
  const model = tab.model;
  const edits = [];
  if (settings.trim_trailing_white_space_on_save) {
    for (let ln = 1; ln <= model.getLineCount(); ln++) {
      const text = model.getLineContent(ln);
      const m = /[ \t]+$/.exec(text);
      if (m) edits.push({ range: new monacoRef.Range(ln, m.index + 1, ln, text.length + 1), text: '' });
    }
  }
  if (settings.ensure_newline_at_eof_on_save) {
    const last = model.getLineCount();
    if (model.getLineContent(last) !== '') {
      const col = model.getLineMaxColumn(last);
      edits.push({ range: new monacoRef.Range(last, col, last, col), text: model.getEOL() });
    }
  }
  if (edits.length) model.pushEditOperations(editor.getSelections(), edits, () => null);
}

async function saveTab(tab) {
  if (!tab || tab.kind !== 'file') return false;
  if (!tab.filePath) return saveTabAs(tab);
  prepareForSave(tab);
  const content = tab.model.getValue();
  const result = await window.api.writeFile(tab.filePath, content, tab.encoding);
  if (result.error) {
    await showDialog({ title: 'Save failed', message: result.error, buttons: [{ label: 'OK', value: 'ok', kind: 'primary' }] });
    return false;
  }
  markSaved(tab, content);
  setMood(pick(SAVE_MOODS), true);
  if (settingsPath && tab.filePath.toLowerCase() === settingsPath.toLowerCase()) loadSettings(false);
  return true;
}

function markSaved(tab, content) {
  tab.savedText = content;
  tab.savedVersion = tab.model.getAlternativeVersionId();
  tab.deleted = false;
  tab.preview = false;
  tab.wasDirty = false;
  renderTabs();
  updateTitle();
  scheduleMiniDiff(tab, 0);
  scheduleSessionSave();
}

async function saveTabAs(tab) {
  if (!tab || tab.kind !== 'file') return false;
  const defaultPath = tab.filePath || (state.folder ? joinPath(state.folder, tab.name === 'untitled' ? 'untitled.txt' : tab.name) : tab.name);
  const fp = await window.api.saveDialog(defaultPath);
  if (!fp) return false;
  prepareForSave(tab);
  const content = tab.model.getValue();
  const result = await window.api.writeFile(fp, content, tab.encoding);
  if (result.error) {
    await showDialog({ title: 'Save failed', message: result.error, buttons: [{ label: 'OK', value: 'ok', kind: 'primary' }] });
    return false;
  }
  if (tab.filePath) window.api.unwatchFile(tab.filePath);
  tab.filePath = fp;
  tab.name = basename(fp);
  const lang = langFromPath(fp);
  if (lang !== 'plaintext' || tab.lang === 'plaintext') setLanguage(tab, lang);
  window.api.watchFile(fp);
  rememberRecent('file', fp);
  markSaved(tab, content);
  setMood(pick(SAVE_MOODS), true);
  return true;
}

async function saveAll() {
  for (const t of tabs.filter(isDirty)) if (!(await saveTab(t))) return;
}

async function revertTab(tab) {
  if (!tab || !tab.filePath) return;
  const r = await window.api.readFile(tab.filePath);
  if (r.error) { setMood('⚠ ' + r.error, true); return; }
  setModelText(tab.model, r.content);
  tab.encoding = r.encoding;
  markSaved(tab, r.content);
  setMood('⏪ Restored from the crypt.', true);
}

function setLanguage(tab, lang) {
  tab.lang = lang;
  monacoRef.editor.setModelLanguage(tab.model, lang);
  updateStatus();
  scheduleSessionSave();
}

// ── external changes ──────────────────────────────────────────

async function onFileChanged(filePath) {
  for (const tab of tabs.filter(t => t.filePath === filePath && t.kind === 'file')) {
    const r = await window.api.readFile(filePath);
    if (r.error) {
      if (r.missing && !tab.deleted) { tab.deleted = true; renderTabs(); setMood(`☠ ${tab.name} was deleted from disk.`, true); }
      continue;
    }
    if (tab.deleted) { tab.deleted = false; window.api.watchFile(filePath); }
    if (r.content === tab.savedText) { renderTabs(); continue; }
    if (!isDirty(tab)) {
      const vs = tab.id === activeId ? editor.saveViewState() : null;
      setModelText(tab.model, r.content);
      markSaved(tab, r.content);
      if (vs) editor.restoreViewState(vs);
      setMood(`🌫 ${tab.name} shifted on disk — reloaded.`, true);
    } else {
      const { value } = await showDialog({
        title: 'Changed on disk',
        message: `"${tab.name}" was changed by something else, and you have unsaved edits.`,
        buttons: [
          { label: 'Keep Mine', value: 'keep' },
          { label: 'Reload', value: 'reload', kind: 'danger' },
        ],
      });
      if (value === 'reload') { setModelText(tab.model, r.content); markSaved(tab, r.content); }
      else tab.savedText = r.content; // diff against what is on disk now
      scheduleMiniDiff(tab, 0);
    }
  }
}

// ── mini diff (gutter markers vs. last save) ──────────────────

function scheduleMiniDiff(tab, delay = 250) {
  if (!settings.mini_diff || tab.kind !== 'file') return;
  clearTimeout(tab.diffTimer);
  tab.diffTimer = setTimeout(() => computeMiniDiff(tab), delay);
}

function computeMiniDiff(tab) {
  if (tab.model.isDisposed()) return;
  const oldLines = tab.savedText.split(/\r?\n/);
  const newLines = tab.model.getLinesContent();
  tab.hunks = (!tab.filePath && !tab.savedText) ? [] : diffLines(oldLines, newLines);
  // edited back to exactly the saved text (e.g. by reverting hunks): clean again
  if (!tab.hunks.length && tab.filePath && !tab.deleted && isDirty(tab) && tab.model.getValue() === tab.savedText) {
    tab.savedVersion = tab.model.getAlternativeVersionId();
    tab.wasDirty = false;
    renderTabs();
    updateTitle();
  }
  const colors = { add: '#8FE3CF', mod: '#F2C6A0', del: '#F2A0B4' };
  const decos = tab.hunks.map(h => ({
    range: new monacoRef.Range(h.start, 1, h.end, 1),
    options: {
      isWholeLine: true,
      linesDecorationsClassName: `md md-${h.type}`,
      overviewRuler: { color: colors[h.type], position: monacoRef.editor.OverviewRulerLane.Left },
      minimap: { color: colors[h.type], position: monacoRef.editor.MinimapPosition.Gutter },
    },
  }));
  tab.diffDecos = tab.model.deltaDecorations(tab.diffDecos, decos);
  if (tab === activeTab()) updateStatusInfo(tab);
}

function clearMiniDiff(tab) {
  clearTimeout(tab.diffTimer);
  tab.hunks = [];
  if (!tab.model.isDisposed()) tab.diffDecos = tab.model.deltaDecorations(tab.diffDecos, []);
}

function gotoModification(forward) {
  const tab = activeTab();
  if (!tab || !tab.hunks.length) { setMood('🕯 No modifications haunt this file.'); return; }
  const line = editor.getPosition().lineNumber;
  const list = tab.hunks;
  const h = forward
    ? (list.find(h => h.start > line) || list[0])
    : ([...list].reverse().find(h => h.end < line && h.start < line) || list[list.length - 1]);
  editor.setPosition({ lineNumber: h.start, column: 1 });
  editor.revealLineInCenterIfOutsideViewport(h.start);
}

function revertHunk() {
  const tab = activeTab();
  if (!tab) return;
  computeMiniDiff(tab);
  const line = editor.getPosition().lineNumber;
  const h = tab.hunks.find(h => line >= h.start && line <= h.end);
  if (!h) { setMood('🕯 Nothing to revert on this line.'); return; }
  const oldLines = tab.savedText.split(/\r?\n/).slice(h.oldStart, h.oldEnd);
  const model = tab.model, eol = model.getEOL();
  const lineCount = model.getLineCount();
  let range, text;
  if (h.newEnd > h.newStart) {
    // replace inserted/modified lines with the saved ones
    const endLine = h.newEnd;
    if (oldLines.length) {
      range = new monacoRef.Range(h.newStart + 1, 1, endLine, model.getLineMaxColumn(endLine));
      text = oldLines.join(eol);
    } else if (endLine < lineCount) {
      range = new monacoRef.Range(h.newStart + 1, 1, endLine + 1, 1);
      text = '';
    } else {
      const startLine = h.newStart;
      range = startLine >= 1
        ? new monacoRef.Range(startLine, model.getLineMaxColumn(startLine), endLine, model.getLineMaxColumn(endLine))
        : new monacoRef.Range(1, 1, endLine, model.getLineMaxColumn(endLine));
      text = '';
    }
  } else {
    // pure deletion: re-insert the saved lines before newStart
    if (h.newStart < lineCount) {
      range = new monacoRef.Range(h.newStart + 1, 1, h.newStart + 1, 1);
      text = oldLines.join(eol) + eol;
    } else {
      const col = model.getLineMaxColumn(lineCount);
      range = new monacoRef.Range(lineCount, col, lineCount, col);
      text = eol + oldLines.join(eol);
    }
  }
  editor.executeEdits('revert-hunk', [{ range, text }]);
  editor.pushUndoStop();
}

// ── bookmarks ─────────────────────────────────────────────────

function bookmarkLines(tab) {
  return tab.bookmarkDecos
    .map(id => tab.model.getDecorationRange(id))
    .filter(Boolean)
    .map(r => r.startLineNumber)
    .sort((a, b) => a - b);
}

function setBookmarks(tab, lines) {
  const uniq = [...new Set(lines)].sort((a, b) => a - b);
  tab.bookmarkDecos = tab.model.deltaDecorations(tab.bookmarkDecos, uniq.map(ln => ({
    range: new monacoRef.Range(ln, 1, ln, 1),
    options: {
      isWholeLine: true,
      glyphMarginClassName: 'bm-glyph',
      glyphMarginHoverMessage: { value: 'Bookmark' },
      stickiness: monacoRef.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
      overviewRuler: { color: '#B8B2FF', position: monacoRef.editor.OverviewRulerLane.Right },
    },
  })));
  if (tab === activeTab()) updateStatusInfo(tab);
}

// rail: list this file's bookmarks and jump to one
async function showBookmarks() {
  const tab = activeTab();
  if (!tab || tab.kind !== 'file') { setMood('Open a file to see its bookmarks.', true); return; }
  const lines = bookmarkLines(tab);
  if (!lines.length) { setMood('No bookmarks in this file — Ctrl+F2 adds one.', true); editor.focus(); return; }
  const it = await quickPick(lines.map(ln => ({
    label: tab.model.getLineContent(ln).trim() || '(blank line)', detail: `line ${ln}`, hint: '', line: ln,
  })), { placeholder: `Bookmarks in ${tab.name}` });
  editor.focus();
  if (!it) return;
  editor.setPosition({ lineNumber: it.line, column: 1 });
  editor.revealLineInCenter(it.line);
}

function toggleBookmark() {
  const tab = activeTab();
  if (!tab) return;
  const lines = new Set(bookmarkLines(tab));
  for (const sel of editor.getSelections()) {
    const ln = sel.positionLineNumber;
    if (lines.has(ln)) lines.delete(ln); else lines.add(ln);
  }
  setBookmarks(tab, [...lines]);
}

function gotoBookmark(forward) {
  const tab = activeTab();
  if (!tab) return;
  const lines = bookmarkLines(tab);
  if (!lines.length) { setMood('🕯 No bookmarks in this file.'); return; }
  const cur = editor.getPosition().lineNumber;
  const ln = forward ? (lines.find(l => l > cur) || lines[0])
                     : ([...lines].reverse().find(l => l < cur) || lines[lines.length - 1]);
  editor.setPosition({ lineNumber: ln, column: 1 });
  editor.revealLineInCenterIfOutsideViewport(ln);
}

function selectAllBookmarks() {
  const tab = activeTab();
  if (!tab) return;
  const lines = bookmarkLines(tab);
  if (!lines.length) return;
  editor.setSelections(lines.map(ln => new monacoRef.Selection(ln, 1, ln, tab.model.getLineMaxColumn(ln))));
}

// ── clipboard history ─────────────────────────────────────────

function captureClipboard() {
  const model = editor.getModel();
  if (!model || !editor.hasTextFocus()) return;
  const sels = editor.getSelections();
  let text;
  if (sels.every(s => s.isEmpty())) {
    text = sels.map(s => model.getLineContent(s.positionLineNumber) + model.getEOL()).join('');
  } else {
    text = sels.map(s => model.getValueInRange(s)).join(model.getEOL());
  }
  if (!text) return;
  state.clipboard = [text, ...state.clipboard.filter(t => t !== text)].slice(0, 15);
}

async function pasteFromHistory() {
  if (!state.clipboard.length) { setMood('🕯 The clipboard ring is empty.'); return; }
  const it = await quickPick(state.clipboard.map((text, i) => ({
    label: text.replace(/\s+/g, ' ').trim().slice(0, 120) || '(whitespace)',
    detail: `${text.split(/\r?\n/).length} line(s)`,
    hint: i === 0 ? 'latest' : '',
    text,
  })), { placeholder: 'Paste from history' });
  editor.focus();
  if (!it) return;
  editor.executeEdits('paste-history', editor.getSelections().map(range => ({ range, text: it.text, forceMoveMarkers: true })));
  editor.pushUndoStop();
}

// ── sidebar / folder tree ─────────────────────────────────────

async function openFolder(dirPath, { expanded = [] } = {}) {
  state.folder = dirPath;
  state.folderFiles = null;
  state.expanded = new Set(expanded);
  rememberRecent('folder', dirPath);
  $('sidebar').classList.remove('hidden');
  $('sidebar-label').textContent = basename(dirPath);
  $('sidebar-label').title = dirPath;
  window.api.watchFolder(dirPath);
  await renderTree();
  updateTitle();
  scheduleSessionSave();
}

let treeRendering = null;

async function renderTree() {
  if (!state.folder) return;
  if (treeRendering) { treeRendering.again = true; return; }
  treeRendering = { again: false };
  try {
    const tree = $('filetree');
    const scroll = tree.scrollTop;
    const frag = document.createDocumentFragment();
    await appendDir(state.folder, frag, 0);
    tree.innerHTML = '';
    tree.appendChild(frag);
    tree.scrollTop = scroll;
    highlightTreeActive();
  } finally {
    const again = treeRendering.again;
    treeRendering = null;
    if (again) renderTree();
  }
}

async function appendDir(dirPath, container, depth) {
  const entries = await window.api.readDir(dirPath);
  for (const e of entries) {
    const item = document.createElement('div');
    item.className = 'ft-item' + (e.isDirectory ? ' ft-dir' : '');
    item.style.paddingLeft = `${10 + depth * 16}px`;
    item.dataset.path = e.path;
    item.tabIndex = -1;
    item.setAttribute('role', 'treeitem');

    const open = e.isDirectory && state.expanded.has(e.path);
    const caret = document.createElement('span');
    caret.className = 'ft-caret';
    caret.innerHTML = e.isDirectory ? SVG_CHEVRON : '';

    const ico = dotEl(iconFromName(e.name, e.isDirectory));

    const lbl = document.createElement('span');
    lbl.className = 'ft-name';
    lbl.textContent = e.name;
    lbl.title = e.path;

    item.append(caret, ico, lbl);
    container.appendChild(item);
    item.addEventListener('contextmenu', ev => { ev.preventDefault(); treeContextMenu(e, ev.clientX, ev.clientY); });

    if (e.isDirectory) {
      if (open) item.setAttribute('aria-expanded', 'true');
      item.addEventListener('click', () => {
        if (state.expanded.has(e.path)) state.expanded.delete(e.path); else state.expanded.add(e.path);
        renderTree();
        scheduleSessionSave();
      });
      if (open) await appendDir(e.path, container, depth + 1);
    } else {
      // Sublime's preview_on_click: single click peeks, double click keeps
      item.addEventListener('click', () => openPath(e.path, { preview: settings.preview_on_click, focus: false }));
      item.addEventListener('dblclick', () => openPath(e.path, { preview: false }));
    }
  }
}

function highlightTreeActive() {
  const tab = activeTab();
  const p = tab && tab.filePath ? tab.filePath.toLowerCase() : null;
  document.querySelectorAll('.ft-item').forEach(i => {
    i.classList.toggle('active', !!p && i.dataset.path.toLowerCase() === p);
  });
}

async function revealInSidebar(filePath) {
  if (!state.folder || !filePath.toLowerCase().startsWith(state.folder.toLowerCase())) return;
  $('sidebar').classList.remove('hidden');
  let dir = dirname(filePath);
  while (dir.length > state.folder.length) { state.expanded.add(dir); dir = dirname(dir); }
  await renderTree();
  const el = [...document.querySelectorAll('.ft-item')].find(i => i.dataset.path.toLowerCase() === filePath.toLowerCase());
  if (el) el.scrollIntoView({ block: 'center' });
}

function treeContextMenu(entry, x, y) {
  const dir = entry.isDirectory ? entry.path : dirname(entry.path);
  showContextMenu(x, y, [
    { label: 'New File…', run: () => promptNewFile(dir) },
    { label: 'New Folder…', run: () => promptNewFolder(dir) },
    '-',
    { label: 'Rename…', run: () => promptRename(entry) },
    { label: entry.isDirectory ? 'Delete Folder' : 'Delete File', run: () => deleteEntry(entry) },
    '-',
    { label: 'Copy Path', run: () => copyText(entry.path, 'Path copied.') },
    { label: 'Open Containing Folder…', run: () => window.api.reveal(entry.path) },
    ...(entry.isDirectory ? [{ label: 'Find in Folder…', run: () => showFindInFiles(entry.path) }] : []),
    ...(/\.html?$/i.test(entry.path) ? [{ label: 'Open in Browser', run: () => window.api.openInBrowser(entry.path) }] : []),
  ]);
}

async function promptNewFile(dir) {
  const { value, text } = await showDialog({
    title: 'New File', message: displayPath(dir) || dir, input: { value: '' },
    buttons: [{ label: 'Cancel', value: null }, { label: 'Create', value: 'ok', kind: 'primary' }],
  });
  if (value !== 'ok' || !text.trim()) return;
  const p = joinPath(dir, text.trim());
  const r = await window.api.newFile(p);
  if (r.error) { setMood('⚠ ' + r.error, true); return; }
  state.expanded.add(dir);
  await renderTree();
  openPath(p);
}

async function promptNewFolder(dir) {
  const { value, text } = await showDialog({
    title: 'New Folder', message: displayPath(dir) || dir, input: { value: '' },
    buttons: [{ label: 'Cancel', value: null }, { label: 'Create', value: 'ok', kind: 'primary' }],
  });
  if (value !== 'ok' || !text.trim()) return;
  const p = joinPath(dir, text.trim());
  const r = await window.api.newFolder(p);
  if (r.error) { setMood('⚠ ' + r.error, true); return; }
  state.expanded.add(dir);
  state.expanded.add(p);
  renderTree();
}

async function promptRename(entry) {
  const name = basename(entry.path);
  const dot = entry.isDirectory ? -1 : name.lastIndexOf('.');
  const { value, text } = await showDialog({
    title: 'Rename', message: '', input: { value: name, select: [0, dot > 0 ? dot : name.length] },
    buttons: [{ label: 'Cancel', value: null }, { label: 'Rename', value: 'ok', kind: 'primary' }],
  });
  if (value !== 'ok' || !text.trim() || text.trim() === name) return;
  const to = joinPath(dirname(entry.path), text.trim());
  const r = await window.api.rename(entry.path, to);
  if (r.error) { setMood('⚠ ' + r.error, true); return; }
  // carry open tabs (and anything under a renamed folder) along
  const from = entry.path.toLowerCase();
  for (const t of tabs) {
    if (!t.filePath) continue;
    const lp = t.filePath.toLowerCase();
    if (lp === from || lp.startsWith(from + '\\')) {
      window.api.unwatchFile(t.filePath);
      t.filePath = to + t.filePath.slice(entry.path.length);
      t.name = basename(t.filePath);
      t.deleted = false;
      setLanguage(t, langFromPath(t.filePath));
      window.api.watchFile(t.filePath);
    }
  }
  if (state.expanded.has(entry.path)) { state.expanded.delete(entry.path); state.expanded.add(to); }
  state.folderFiles = null;
  renderTabs();
  updateTitle();
  renderTree();
}

async function deleteEntry(entry) {
  const { value } = await showDialog({
    title: entry.isDirectory ? 'Delete Folder' : 'Delete File',
    message: `Send "${basename(entry.path)}" to the Recycle Bin?`,
    buttons: [{ label: 'Cancel', value: null }, { label: 'Delete', value: 'ok', kind: 'danger' }],
  });
  if (value !== 'ok') return;
  const r = await window.api.trash(entry.path);
  if (r.error) { setMood('⚠ ' + r.error, true); return; }
  state.folderFiles = null;
  renderTree();
}

function toggleSidebar() {
  $('sidebar').classList.toggle('hidden');
  scheduleSessionSave();
}

function initSidebarResize() {
  const handle = document.createElement('div');
  handle.className = 'sidebar-resize';
  $('sidebar').appendChild(handle);
  handle.addEventListener('mousedown', e => {
    e.preventDefault();
    const startX = e.clientX, startW = $('sidebar').offsetWidth;
    document.body.classList.add('resizing');
    const move = ev => setSidebarWidth(startW + ev.clientX - startX);
    const up = () => {
      document.body.classList.remove('resizing');
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
      scheduleSessionSave();
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  });
}

function setSidebarWidth(w) {
  state.sidebarWidth = Math.max(160, Math.min(560, Math.round(w)));
  document.documentElement.style.setProperty('--sidebar-w', state.sidebarWidth + 'px');
}

// ── Goto Anything (Ctrl+P, Ctrl+R, Ctrl+G, Ctrl+;) ────────────

async function folderFiles() {
  if (!state.folder) return [];
  if (!state.folderFiles) state.folderFiles = await window.api.listFiles(state.folder);
  return state.folderFiles;
}

function parseGotoQuery(q) {
  const m = /^(.*?)([:@#])(.*)$/.exec(q);
  if (!m) return { file: q, op: null, arg: '' };
  return { file: m[1], op: m[2], arg: m[3] };
}

function showGoto(prefix = '') {
  const origin = activeTab();
  const originView = origin ? editor.saveViewState() : null;
  const originDecos = [];
  let previewTab = null;   // tab opened only for preview while browsing
  let committed = false;

  const restore = () => {
    if (previewTab && tabs.includes(previewTab) && previewTab.preview) closeTab(previewTab.id, { force: true });
    if (origin && tabs.includes(origin)) {
      switchTab(origin.id, { noMru: true });
      if (originView) editor.restoreViewState(originView);
    }
  };

  const clearLineHighlight = () => { if (editor.getModel()) editor.deltaDecorations(originDecos.splice(0), []); };
  const highlightLine = ln => {
    clearLineHighlight();
    originDecos.push(...editor.deltaDecorations([], [{
      range: new monacoRef.Range(ln, 1, ln, 1),
      options: { isWholeLine: true, className: 'goto-line-hl' },
    }]));
    editor.revealLineInCenter(ln);
  };

  async function fileItems(q) {
    const rel = await folderFiles();
    const seen = new Set();
    const pool = [];
    const add = (abs, shown) => {
      const k = abs.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      pool.push({ abs, shown });
    };
    for (const id of state.mru) { const t = tabs.find(x => x.id === id); if (t && t.filePath && t.kind === 'file') add(t.filePath, displayPath(t.filePath)); }
    for (const p of state.recentFiles) add(p, displayPath(p));
    for (const r of rel) add(joinPath(state.folder, r), r);

    const toItem = (p, m) => {
      const base = basename(p.shown);
      const baseStart = p.shown.length - base.length;
      const idx = m ? m.indices : [];
      return {
        kind: 'file', path: p.abs, icon: iconFromName(base, false),
        label: base,
        labelHtml: highlightMatches(base, idx.filter(i => i >= baseStart).map(i => i - baseStart)),
        detailHtml: highlightMatches(p.shown, idx.filter(i => i < baseStart)),
        hint: tabs.some(t => t.filePath === p.abs && t.kind === 'file') ? 'open' : '',
      };
    };
    if (!q) return pool.slice(0, 80).map(p => toItem(p, null));
    const scored = [];
    for (const p of pool) {
      const m = fuzzyMatch(q, p.shown);
      if (m) scored.push({ p, m });
    }
    scored.sort((a, b) => b.m.score - a.m.score);
    return scored.slice(0, 80).map(({ p, m }) => toItem(p, m));
  }

  function symbolItems(tab, q) {
    const syms = extractSymbols(tab.model.getValue(), tab.lang);
    const list = q
      ? syms.map(s => ({ s, m: fuzzyMatch(q, s.name) })).filter(x => x.m).sort((a, b) => b.m.score - a.m.score)
      : syms.map(s => ({ s, m: null }));
    return list.slice(0, 200).map(({ s, m }) => ({
      kind: 'line', line: s.line, col: 1,
      label: s.name, labelHtml: highlightMatches(s.name, m ? m.indices : []),
      detail: `${s.kind} · line ${s.line}`,
    }));
  }

  function wordItems(tab, q) {
    if (!q) return [];
    const matches = tab.model.findMatches(q, false, false, false, null, false, 200);
    return matches.map(mt => {
      const ln = mt.range.startLineNumber;
      return { kind: 'line', line: ln, col: mt.range.startColumn, length: q.length,
               label: tab.model.getLineContent(ln).trim().slice(0, 140) || '(blank)', detail: `line ${ln}` };
    });
  }

  async function targetTab(fileQuery) {
    if (!fileQuery) return activeTab();
    const items = await fileItems(fileQuery);
    if (!items.length) return null;
    const tab = await previewFile(items[0].path);
    return tab;
  }

  async function previewFile(p) {
    const existing = tabs.find(t => t.filePath && t.filePath.toLowerCase() === p.toLowerCase() && t.kind === 'file');
    if (existing) { switchTab(existing.id, { noMru: true, focus: false }); return existing; }
    const t = await openPath(p, { preview: true, focus: false, noMru: true });
    if (t && t.preview) previewTab = t;
    return t;
  }

  QuickPanel.show({
    wide: true,
    value: prefix,
    selectValue: false,
    placeholder: 'Goto Anything — file, :line, @symbol, #term',
    items: async q => {
      const { file, op, arg } = parseGotoQuery(q);
      if (!op) return fileItems(file);
      const tab = await targetTab(file);
      if (!tab) return [];
      if (op === ':') {
        const n = parseInt(arg, 10);
        const count = tab.model.getLineCount();
        if (!n) return [{ kind: 'info', label: `Type a line number between 1 and ${count}`, detail: tab.name }];
        const ln = Math.min(n, count);
        return [{ kind: 'line', line: ln, col: 1, label: `Go to line ${ln}`, detail: tab.model.getLineContent(ln).trim().slice(0, 140) }];
      }
      if (op === '@') return symbolItems(tab, arg);
      return wordItems(tab, arg);
    },
    onSelect: async (item, q) => {
      if (!item) return;
      if (item.kind === 'file') { clearLineHighlight(); await previewFile(item.path); }
      else if (item.kind === 'line') highlightLine(item.line);
    },
    onAccept: async (item, q) => {
      committed = true;
      clearLineHighlight();
      if (!item || item.kind === 'info') { restore(); return; }
      if (item.kind === 'file') {
        await openPath(item.path, { preview: false });
      } else {
        const tab = activeTab();
        if (tab && tab.preview) { tab.preview = false; renderTabs(); }
        touchMru(activeId);
        editor.setSelection(new monacoRef.Selection(item.line, item.col, item.line, item.col + (item.length || 0)));
        editor.revealLineInCenterIfOutsideViewport(item.line);
        editor.focus();
      }
    },
    onCancel: () => { clearLineHighlight(); if (!committed) restore(); if (editor) editor.focus(); },
  });
}

// ── command palette ───────────────────────────────────────────

const COMMANDS = [];
function command(caption, run, keys = '', when = null) { COMMANDS.push({ caption, run, keys, when }); }

const hasTab  = () => !!activeTab();
const hasFile = () => !!(activeTab() && activeTab().filePath && activeTab().kind === 'file');
const runEditorAction = id => Object.assign(
  () => { editor.focus(); const a = editor.getAction(id); if (a) a.run(); else editor.trigger('palette', id, null); },
  { actionId: id });

function registerCommands() {
  command('File: New File', newUntitled, 'Ctrl+N');
  command('File: Open File…', promptOpenFile, 'Ctrl+O');
  command('File: Open Folder…', promptOpenFolder, 'Ctrl+Shift+O');
  command('File: Open Recent…', openRecent);
  command('File: Reopen Closed Tab', reopenClosedTab, 'Ctrl+Shift+T');
  command('File: Save', () => saveTab(activeTab()), 'Ctrl+S', hasTab);
  command('File: Save As…', () => saveTabAs(activeTab()), 'Ctrl+Shift+S', hasTab);
  command('File: Save All', saveAll);
  command('File: Revert File', () => revertTab(activeTab()), '', hasFile);
  command('File: Close Tab', () => activeId && closeTab(activeId), 'Ctrl+W', hasTab);
  command('File: Close All Tabs', () => closeTabs([...tabs]), '', hasTab);
  command('File: Close Folder', closeFolder, '', () => !!state.folder);
  command('File: Copy Path', () => copyText(activeTab().filePath, 'Path copied.'), '', hasFile);
  command('File: Copy Name', () => copyText(activeTab().name, 'Name copied.'), '', hasTab);
  command('File: Open Containing Folder…', () => window.api.reveal(activeTab().filePath), '', hasFile);
  command('File: Reveal in Side Bar', () => revealInSidebar(activeTab().filePath), '', hasFile);
  command('File: Open in Browser', () => window.api.openInBrowser(activeTab().filePath), '', () => hasFile() && /\.html?$/i.test(activeTab().filePath));
  command('File: Rename…', () => promptRename({ path: activeTab().filePath, isDirectory: false }), '', hasFile);

  command('Goto: Goto Anything', () => showGoto(), 'Ctrl+P');
  command('Goto: Goto Symbol', () => showGoto('@'), 'Ctrl+R', hasTab);
  command('Goto: Goto Line', () => showGoto(':'), 'Ctrl+G', hasTab);
  command('Goto: Search in File', () => showGoto('#'), 'Ctrl+;', hasTab);
  command('Goto: Next Modification', () => gotoModification(true), 'Ctrl+.', hasTab);
  command('Goto: Previous Modification', () => gotoModification(false), 'Ctrl+,', hasTab);
  command('Goto: Revert Diff Hunk', revertHunk, 'Ctrl+K, Ctrl+Z', hasTab);
  command('Goto: Jump to Matching Bracket', runEditorAction('editor.action.jumpToBracket'), 'Ctrl+M', hasTab);

  command('Bookmarks: Toggle Bookmark', toggleBookmark, 'Ctrl+F2', hasTab);
  command('Bookmarks: Next Bookmark', () => gotoBookmark(true), 'F2', hasTab);
  command('Bookmarks: Previous Bookmark', () => gotoBookmark(false), 'Shift+F2', hasTab);
  command('Bookmarks: Clear Bookmarks', () => setBookmarks(activeTab(), []), 'Ctrl+Shift+F2', hasTab);
  command('Bookmarks: Select All Bookmarks', selectAllBookmarks, 'Alt+F2', hasTab);

  command('Find: Find…', runEditorAction('actions.find'), 'Ctrl+F', hasTab);
  command('Find: Replace…', runEditorAction('editor.action.startFindReplaceAction'), 'Ctrl+H', hasTab);
  command('Find: Find in Files…', () => showFindInFiles(), 'Ctrl+Shift+F');
  command('Find: Next Result', () => gotoResult(true), 'F4');
  command('Find: Previous Result', () => gotoResult(false), 'Shift+F4');
  command('Find: Quick Find All', runEditorAction('editor.action.selectHighlights'), 'Alt+F3', hasTab);

  command('Selection: Split into Lines', runEditorAction('editor.action.insertCursorAtEndOfEachLineSelected'), 'Ctrl+Shift+L', hasTab);
  command('Selection: Expand to Line', runEditorAction('expandLineSelection'), 'Ctrl+L', hasTab);
  command('Selection: Expand Selection', runEditorAction('editor.action.smartSelect.expand'), 'Ctrl+Shift+A', hasTab);
  command('Selection: Expand to Brackets', runEditorAction('editor.action.selectToBracket'), 'Ctrl+Shift+M', hasTab);
  command('Selection: Add Next Occurrence', runEditorAction('editor.action.addSelectionToNextFindMatch'), 'Ctrl+D', hasTab);
  command('Selection: Add Cursor Above', runEditorAction('editor.action.insertCursorAbove'), 'Ctrl+Alt+Up', hasTab);
  command('Selection: Add Cursor Below', runEditorAction('editor.action.insertCursorBelow'), 'Ctrl+Alt+Down', hasTab);

  command('Edit: Paste from History', pasteFromHistory, 'Ctrl+K, Ctrl+V', hasTab);
  command('Edit: Duplicate Line', runEditorAction('editor.action.copyLinesDownAction'), 'Ctrl+Shift+D', hasTab);
  command('Edit: Delete Line', runEditorAction('editor.action.deleteLines'), 'Ctrl+Shift+K', hasTab);
  command('Edit: Swap Line Up', runEditorAction('editor.action.moveLinesUpAction'), 'Ctrl+Shift+Up', hasTab);
  command('Edit: Swap Line Down', runEditorAction('editor.action.moveLinesDownAction'), 'Ctrl+Shift+Down', hasTab);
  command('Edit: Join Lines', runEditorAction('editor.action.joinLines'), 'Ctrl+Shift+J', hasTab);
  command('Edit: Toggle Comment', runEditorAction('editor.action.commentLine'), 'Ctrl+/', hasTab);
  command('Edit: Toggle Block Comment', runEditorAction('editor.action.blockComment'), 'Ctrl+Shift+/', hasTab);
  command('Edit: Transpose', runEditorAction('editor.action.transposeLetters'), 'Ctrl+T', hasTab);
  command('Edit: Sort Lines', runEditorAction('editor.action.sortLinesAscending'), 'F9', hasTab);
  command('Edit: Sort Lines Descending', runEditorAction('editor.action.sortLinesDescending'), '', hasTab);
  command('Edit: Remove Duplicate Lines', runEditorAction('editor.action.removeDuplicateLines'), '', hasTab);
  command('Edit: Trim Trailing White Space', runEditorAction('editor.action.trimTrailingWhitespace'), '', hasTab);
  command('Convert Case: Upper Case', runEditorAction('editor.action.transformToUppercase'), 'Ctrl+K, Ctrl+U', hasTab);
  command('Convert Case: Lower Case', runEditorAction('editor.action.transformToLowercase'), 'Ctrl+K, Ctrl+L', hasTab);
  command('Convert Case: Title Case', runEditorAction('editor.action.transformToTitlecase'), '', hasTab);
  command('Convert Case: snake_case', runEditorAction('editor.action.transformToSnakecase'), '', hasTab);
  command('Convert Case: kebab-case', runEditorAction('editor.action.transformToKebabcase'), '', hasTab);
  command('Code Folding: Fold', runEditorAction('editor.fold'), 'Ctrl+Shift+[', hasTab);
  command('Code Folding: Unfold', runEditorAction('editor.unfold'), 'Ctrl+Shift+]', hasTab);
  command('Code Folding: Fold All', runEditorAction('editor.foldAll'), '', hasTab);
  command('Code Folding: Unfold All', runEditorAction('editor.unfoldAll'), 'Ctrl+K, Ctrl+0', hasTab);

  command('Indentation: Convert to Spaces', runEditorAction('editor.action.indentationToSpaces'), '', hasTab);
  command('Indentation: Convert to Tabs', runEditorAction('editor.action.indentationToTabs'), '', hasTab);
  command('Indentation: Reindent Lines', runEditorAction('editor.action.reindentlines'), '', hasTab);
  command('Indentation: Set Indentation…', pickIndentation, '', hasTab);
  command('Set Syntax…', pickSyntax, '', hasTab);
  command('Line Endings: Windows (CRLF)', () => setEol('CRLF'), '', hasTab);
  command('Line Endings: Unix (LF)', () => setEol('LF'), '', hasTab);
  command('Encoding: Save with Encoding…', pickEncoding, '', hasFile);

  command('View: Toggle Side Bar', toggleSidebar, 'Ctrl+B');
  command('View: Toggle Minimap', () => toggleSetting('minimap'));
  command('View: Toggle Word Wrap', () => toggleSetting('word_wrap'), 'Alt+Z');
  command('View: Toggle Line Numbers', () => toggleSetting('line_numbers'));
  command('View: Toggle White Space', () => { settings.draw_white_space = settings.draw_white_space === 'all' ? 'selection' : 'all'; applySettings(); });
  command('View: Toggle Mini Diff', () => toggleSetting('mini_diff'));
  command('View: Toggle Full Screen', () => window.api.winFullscreen(), 'F11');
  command('View: Toggle Distraction Free Mode', toggleDistractionFree, 'Shift+F11');
  command('View: Increase Font Size', () => changeFontSize(1), 'Ctrl+=');
  command('View: Decrease Font Size', () => changeFontSize(-1), 'Ctrl+-');
  command('View: Reset Font Size', () => changeFontSize(0));
  command('View: Toggle Spooky Ambience', () => toggleSetting('spooky_ambience'));

  command('Preferences: Settings', () => openPath(settingsPath));
  command('Preferences: Key Bindings Reference', showKeyBindings);
}

function toggleSetting(key) {
  settings[key] = !settings[key];
  applySettings();
  setMood(`⚙ ${key.replace(/_/g, ' ')}: ${settings[key] ? 'on' : 'off'} (this session — edit Preferences to keep it)`);
}

function changeFontSize(delta) {
  state.fontDelta = delta === 0 ? 0 : Math.max(-8, Math.min(24, state.fontDelta + delta));
  applySettings();
  scheduleSessionSave();
}

function showPalette() {
  const monacoActions = editor ? editor.getSupportedActions()
    .filter(a => a.label && !a.id.startsWith('specter.'))
    .map(a => ({ id: a.id, caption: 'Editor: ' + a.label, run: () => { editor.focus(); a.run(); }, keys: '' })) : [];
  const ours = COMMANDS.filter(c => !c.when || c.when());
  // hide Monaco's copy of any action Specter already lists under its own name
  const wrapped = new Set(COMMANDS.map(c => c.run.actionId).filter(Boolean));
  const ourLabels = new Set(ours.map(c => c.caption.replace(/^[^:]+:\s*/, '').toLowerCase()));
  const all = [...ours, ...monacoActions.filter(a => !wrapped.has(a.id) && !ourLabels.has(a.caption.slice(8).toLowerCase()))];
  QuickPanel.show({
    placeholder: 'Command Palette',
    items: q => {
      const list = q
        ? all.map(c => ({ c, m: fuzzyMatch(q, c.caption) })).filter(x => x.m).sort((a, b) => b.m.score - a.m.score)
        : all.map(c => ({ c, m: null }));
      return list.slice(0, 150).map(({ c, m }) => ({
        label: c.caption, labelHtml: highlightMatches(c.caption, m ? m.indices : []), hint: c.keys, run: c.run,
      }));
    },
    onAccept: it => { if (it) it.run(); },
    onCancel: () => { if (activeTab()) editor.focus(); },
  });
}

async function showKeyBindings() {
  const it = await quickPick(COMMANDS.filter(c => c.keys).map(c => ({ label: c.caption, hint: c.keys, run: c.run })),
                             { placeholder: 'Key bindings — Enter runs the command' });
  if (it) it.run();
}

async function openRecent() {
  const entries = [
    ...state.recentFolders.map(p => ({ label: basename(p), detail: p, icon: 'dir', run: () => openFolder(p) })),
    ...state.recentFiles.map(p => ({ label: basename(p), detail: p, icon: iconFromName(p, false), run: () => openPath(p) })),
  ];
  const it = await quickPick(entries, { placeholder: 'Open Recent' });
  if (it) it.run();
}

async function pickSyntax() {
  const tab = activeTab();
  const langs = monacoRef.languages.getLanguages()
    .map(l => ({ label: (l.aliases && l.aliases[0]) || langLabel(l.id), id: l.id }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const it = await quickPick(langs.map(l => ({ ...l, hint: l.id === tab.lang ? 'current' : '' })), { placeholder: 'Set syntax' });
  editor.focus();
  if (it) setLanguage(tab, it.id);
}

async function pickIndentation() {
  const tab = activeTab();
  const choices = [];
  for (const n of [2, 4, 8]) choices.push({ label: `Indent Using Spaces: ${n}`, spaces: true, n });
  for (const n of [2, 4, 8]) choices.push({ label: `Indent Using Tabs: Width ${n}`, spaces: false, n });
  choices.push({ label: 'Guess Settings From Buffer', guess: true });
  choices.push({ label: 'Convert Indentation to Spaces', action: 'editor.action.indentationToSpaces' });
  choices.push({ label: 'Convert Indentation to Tabs', action: 'editor.action.indentationToTabs' });
  const it = await quickPick(choices, { placeholder: 'Indentation' });
  editor.focus();
  if (!it) return;
  if (it.action) runEditorAction(it.action)();
  else if (it.guess) tab.model.detectIndentation(settings.translate_tabs_to_spaces, settings.tab_size);
  else tab.model.updateOptions({ insertSpaces: it.spaces, tabSize: it.n });
  updateStatus();
}

function setEol(eol) {
  const tab = activeTab();
  tab.model.pushEOL(eol === 'LF' ? monacoRef.editor.EndOfLineSequence.LF : monacoRef.editor.EndOfLineSequence.CRLF);
  updateStatus();
}

async function pickEolMenu() {
  const it = await quickPick([{ label: 'Windows (CRLF)', eol: 'CRLF' }, { label: 'Unix (LF)', eol: 'LF' }], { placeholder: 'Line endings' });
  editor.focus();
  if (it) setEol(it.eol);
}

async function pickEncoding() {
  const tab = activeTab();
  const it = await quickPick(Object.entries(ENCODING_LABELS).map(([id, label]) => ({ label, id, hint: id === tab.encoding ? 'current' : '' })),
                             { placeholder: 'Save with encoding' });
  editor.focus();
  if (!it) return;
  tab.encoding = it.id;
  updateStatus();
  if (tab.filePath) saveTab(tab);
}

function closeFolder() {
  state.folder = null;
  state.folderFiles = null;
  state.expanded.clear();
  window.api.watchFolder(null);
  $('filetree').innerHTML = '';
  const empty = document.createElement('div');
  empty.className = 'filetree-empty';
  empty.id = 'filetree-empty';
  empty.innerHTML = '<p>No folder open</p><button class="ghost-btn" id="btn-open-folder-2">Open folder</button>';
  $('filetree').appendChild(empty);
  $('btn-open-folder-2').addEventListener('click', promptOpenFolder);
  $('sidebar-label').textContent = 'Explorer';
  updateTitle();
  scheduleSessionSave();
}

// ── find in files ─────────────────────────────────────────────

function showFindInFiles(where = null) {
  const panel = $('fif');
  panel.hidden = false;
  const tab = activeTab();
  const sel = tab && editor.getModel() ? editor.getModel().getValueInRange(editor.getSelection()) : '';
  if (sel && !sel.includes('\n')) $('fif-query').value = sel;
  $('fif-where').value = where || state.folder || (tab && tab.filePath ? dirname(tab.filePath) : '');
  $('fif-query').focus();
  $('fif-query').select();
}

function hideFindInFiles() {
  $('fif').hidden = true;
  if (activeTab()) editor.focus();
}

async function runFindInFiles() {
  const query = $('fif-query').value;
  const root = $('fif-where').value.trim();
  if (!query) return;
  if (!root) { setMood('⚠ Choose a folder to search — open one, or type a path in "Where".', true); return; }
  if (state.fif.regex) {
    try { new RegExp(query); } catch (err) { setMood('⚠ ' + err.message, true); return; }
  }
  setMood('🔮 Scrying the crypt…');
  const r = await window.api.findInFiles({ root, query, regex: state.fif.regex, caseSensitive: state.fif.caseSensitive, wholeWord: state.fif.wholeWord });
  if (r.error) { setMood('⚠ ' + r.error, true); return; }
  hideFindInFiles();
  showResults(query, root, r);
}

function showResults(query, root, r) {
  const lines = [`Searching ${r.filesSearched} file${r.filesSearched === 1 ? '' : 's'} for "${query}"${r.truncated ? ' (stopped at 5000 matches)' : ''}`, ''];
  const map = {};
  const ranges = [];
  for (const { file, matches } of r.results) {
    lines.push(`${file}:`);
    for (const m of matches) {
      const prefix = `  ${String(m.line).padStart(5)}: `;
      lines.push(prefix + m.text);
      map[lines.length] = { file, line: m.line, col: m.col, len: m.len };
      ranges.push({ line: lines.length, start: prefix.length + m.col, end: prefix.length + m.col + m.len });
    }
    lines.push('');
  }
  const fileCount = r.results.length;
  lines.push(`${r.matchCount} match${r.matchCount === 1 ? '' : 'es'} across ${fileCount} file${fileCount === 1 ? '' : 's'}`);
  const text = lines.join('\n');

  let tab = tabs.find(t => t.kind === 'results');
  if (tab) {
    setModelText(tab.model, text);
    switchTab(tab.id);
  } else {
    tab = createTab({ kind: 'results', name: 'Find Results', lang: 'specter-find-results', savedText: text, eol: 'LF' });
  }
  tab.resultMap = map;
  tab.resultLines = Object.keys(map).map(Number);
  tab.resultCursor = -1;
  tab.resultDecos = tab.model.deltaDecorations(tab.resultDecos || [], ranges.map(rg => ({
    range: new monacoRef.Range(rg.line, rg.start, rg.line, rg.end),
    options: { inlineClassName: 'fr-match' },
  })));
  editor.setPosition({ lineNumber: 1, column: 1 });
  setMood(`🔮 ${r.matchCount} match${r.matchCount === 1 ? '' : 'es'} rose from ${fileCount} file${fileCount === 1 ? '' : 's'}.`, true);
}

function openResultAt(tab, lineNumber) {
  const target = tab.resultMap && tab.resultMap[lineNumber];
  if (!target) return false;
  openPath(target.file, { line: target.line, col: target.col, length: target.len });
  return true;
}

function gotoResult(forward) {
  const tab = tabs.find(t => t.kind === 'results');
  if (!tab || !tab.resultLines.length) return;
  const n = tab.resultLines.length;
  tab.resultCursor = forward ? (tab.resultCursor + 1) % n : (tab.resultCursor - 1 + n) % n;
  openResultAt(tab, tab.resultLines[tab.resultCursor]);
}

// ── distraction free ──────────────────────────────────────────

function toggleDistractionFree() {
  const on = !document.body.classList.contains('distraction-free');
  document.body.classList.toggle('distraction-free', on);
  window.api.winFullscreen(on);
  applySettings();
  if (activeTab()) editor.focus();
}

// ── status bar & title ────────────────────────────────────────

let moodTimer = null;

// Messages keep their wording but lose the emoji prefix: the Wraith status
// bar is text only.
function setMood(msg, flash = false) {
  const el = $('status-mood');
  el.textContent = String(msg).replace(/^[^\p{L}\p{N}"'(“‘\[]+/u, '');
  el.classList.remove('flash');
  if (flash) { void el.offsetWidth; el.classList.add('flash'); }
}

function startMoods() {
  clearInterval(moodTimer);
  moodTimer = setInterval(() => { if (settings.spooky_ambience) setMood(pick(MOODS)); }, 18000);
}

function updateStatus() {
  const tab = activeTab();
  const right = $('status-right');
  right.classList.toggle('empty', !tab);
  if (!tab || !editor || !editor.getModel()) return;
  const model = tab.model;
  const sels = editor.getSelections() || [];
  const pos = editor.getPosition();
  let text = pos ? `Ln ${pos.lineNumber}, Col ${pos.column}` : '';
  const nonEmpty = sels.filter(s => !s.isEmpty());
  if (sels.length > 1) {
    const chars = nonEmpty.reduce((n, s) => n + model.getValueLengthInRange(s), 0);
    text = `${sels.length} selection regions` + (chars ? `, ${chars} characters selected` : '');
  } else if (nonEmpty.length === 1) {
    const s = nonEmpty[0];
    const chars = model.getValueLengthInRange(s);
    const lines = s.endLineNumber - s.startLineNumber + 1;
    text += lines > 1 ? ` · ${lines} lines, ${chars} characters selected` : ` · ${chars} characters selected`;
  }
  $('s-pos').textContent = text;
  updateStatusInfo(tab);
  updateCrumbs(tab, pos);
  const o = model.getOptions();
  $('s-indent').textContent = o.insertSpaces ? `Spaces: ${o.indentSize || o.tabSize}` : `Tab Size: ${o.tabSize}`;
  $('s-eol').textContent = model.getEOL() === '\r\n' ? 'CRLF' : 'LF';
  $('s-enc').textContent = ENCODING_LABELS[tab.encoding] || tab.encoding;
  $('s-lang').textContent = langLabel(tab.lang);
}

function updateStatusInfo(tab = activeTab()) {
  const el = $('status-info');
  if (!tab || tab.kind !== 'file' || tab.model.isDisposed()) { el.textContent = ''; return; }
  const n = (tab.hunks || []).length, b = bookmarkLines(tab).length;
  const parts = [];
  if (n) parts.push(`${n} change${n === 1 ? '' : 's'}`);
  if (b) parts.push(`${b} bookmark${b === 1 ? '' : 's'}`);
  el.textContent = parts.length ? parts.join(' · ') : (tab.filePath ? 'No changes' : 'Unsaved');
}

// haunt / src / spellbook.js / summon()
let crumbSyms = { model: null, version: -1, list: [] };
function updateCrumbs(tab = activeTab(), pos = editor && editor.getPosition()) {
  const el = $('crumbs');
  if (!tab) { el.textContent = ''; return; }
  const segs = [];
  if (tab.filePath) {
    const rel = displayPath(tab.filePath);
    if (rel !== tab.filePath && state.folder) segs.push(basename(state.folder));
    segs.push(...rel.split(/[\\/]/).slice(rel === tab.filePath ? -2 : 0, -1));
  }
  let sym = null;
  if (tab.kind === 'file' && pos && typeof extractSymbols === 'function') {
    const v = tab.model.getVersionId();
    if (crumbSyms.model !== tab.model || crumbSyms.version !== v) {
      crumbSyms = { model: tab.model, version: v, list: tab.model.getLineCount() < 20000 ? extractSymbols(tab.model.getValue(), tab.lang) : [] };
    }
    for (const s of crumbSyms.list) if (s.line <= pos.lineNumber) sym = s; else break;
  }
  const sep = '<span class="crumb-sep">/</span>';
  el.innerHTML = [
    ...segs.map(s => `<span>${escapeHtml(s)}</span>`),
    `<span class="crumb-file">${escapeHtml(tab.name)}</span>`,
    ...(sym ? [`<span class="crumb-sym">${escapeHtml(sym.name)}${/function|method/.test(sym.kind) ? '()' : ''}</span>`] : []),
  ].join(sep);
}

function updateTitle() {
  const tab = activeTab();
  const name = tab ? tab.name : 'Specter';
  const where = tab && tab.filePath ? dirname(displayPath(tab.filePath)) : (state.folder ? basename(state.folder) : '');
  $('tc-file').innerHTML = tab
    ? (isDirty(tab) ? '<span class="tc-dirty">●</span> ' : '') + escapeHtml(name)
    : 'Search files, symbols, commands';
  $('tc-dir').textContent = tab && where && where !== name ? where : '';
  updateCrumbs(tab);
  document.title = tab ? `${name}${state.folder ? ' — ' + basename(state.folder) : ''} — Specter` : 'Specter';
}

function renderRecent() {
  const wrap = $('welcome-recent');
  const list = $('welcome-recent-list');
  const items = [
    ...state.recentFolders.slice(0, 3).map(p => ({ p, folder: true })),
    ...state.recentFiles.slice(0, 2).map(p => ({ p, folder: false })),
  ];
  wrap.hidden = !items.length;
  list.innerHTML = '';
  for (const { p, folder } of items) {
    const b = document.createElement('button');
    b.className = 'recent-item';
    b.title = p;
    b.innerHTML = `<span class="recent-icon">${folder ? SVG_FOLDER : SVG_FILE}</span><span class="recent-name">${escapeHtml(basename(p))}</span><span class="recent-dir">${escapeHtml(dirname(p))}</span>`;
    b.addEventListener('click', () => folder ? openFolder(p) : openPath(p));
    list.appendChild(b);
  }
}

async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); setMood('📋 ' + msg, true); }
  catch { setMood('⚠ Clipboard refused the offering.', true); }
}

// ── session (hot exit) ────────────────────────────────────────

let sessionTimer = null;

function scheduleSessionSave() {
  if (state.restoring) return;
  clearTimeout(sessionTimer);
  sessionTimer = setTimeout(saveSession, 1500);
}

function buildSession() {
  const act = activeTab();
  if (act && editor.getModel() === act.model) act.viewState = editor.saveViewState();
  const keepTabs = settings.remember_open_files || settings.hot_exit;
  const saved = [];
  if (keepTabs) {
    for (const t of tabs) {
      if (t.kind !== 'file') continue;
      const dirty = isDirty(t);
      if (!settings.remember_open_files && !dirty) continue;
      if (!t.filePath && !dirty) continue;
      if (dirty && !settings.hot_exit && !t.filePath) continue;
      saved.push({
        filePath: t.filePath, name: t.name, lang: t.lang, encoding: t.encoding,
        content: dirty && settings.hot_exit ? t.model.getValue() : null,
        viewState: t.viewState, preview: t.preview, active: t === act,
        bookmarks: bookmarkLines(t),
      });
    }
  }
  return {
    version: 1,
    folder: state.folder,
    expanded: [...state.expanded],
    sidebarHidden: $('sidebar').classList.contains('hidden'),
    sidebarWidth: state.sidebarWidth,
    fontDelta: state.fontDelta,
    tabs: saved,
    closed: state.closed.slice(-30),
    recentFiles: state.recentFiles,
    recentFolders: state.recentFolders,
    fif: { regex: state.fif.regex, caseSensitive: state.fif.caseSensitive, wholeWord: state.fif.wholeWord },
  };
}

function saveSession() {
  clearTimeout(sessionTimer);
  return window.api.saveSession(buildSession());
}

async function restoreSession() {
  const s = await window.api.loadSession();
  if (!s) return;
  state.restoring = true;
  try {
    state.recentFiles   = s.recentFiles || [];
    state.recentFolders = s.recentFolders || [];
    state.closed        = s.closed || [];
    state.fontDelta     = s.fontDelta || 0;
    if (s.fif) Object.assign(state.fif, s.fif);
    if (s.sidebarWidth) setSidebarWidth(s.sidebarWidth);
    if (s.folder) await openFolder(s.folder, { expanded: s.expanded || [] });
    if (s.sidebarHidden) $('sidebar').classList.add('hidden');

    let activate = null;
    for (const st of s.tabs || []) {
      let disk = null, encoding = st.encoding || 'utf-8', eol = 'CRLF', missing = false;
      if (st.filePath) {
        const r = await window.api.readFile(st.filePath);
        if (r.error) { missing = true; if (st.content === null) continue; }
        else { disk = r.content; encoding = r.encoding; eol = r.eol; }
      }
      const tab = createTab({
        filePath: st.filePath, name: st.filePath ? null : st.name, lang: st.lang,
        savedText: disk === null ? '' : disk, content: st.content, encoding, eol,
        preview: !!st.preview, activate: false,
      });
      if (missing) tab.deleted = true;
      tab.viewState = st.viewState || null;
      if (st.bookmarks && st.bookmarks.length) setBookmarks(tab, st.bookmarks.filter(n => n <= tab.model.getLineCount()));
      tab.wasDirty = isDirty(tab);
      if (st.active) activate = tab;
    }
    if (tabs.length) switchTab((activate || tabs[tabs.length - 1]).id);
  } finally {
    state.restoring = false;
  }
  renderTabs();
  syncVisible();
  applySettings();
}

async function onBeforeClose() {
  window.api.closeAck();
  if (!settings.hot_exit) {
    const dirty = tabs.filter(isDirty);
    if (dirty.length) {
      const { value } = await showDialog({
        title: 'Unsaved changes',
        message: `${dirty.length} file${dirty.length > 1 ? 's have' : ' has'} unsaved changes that will vanish into the void.`,
        buttons: [
          { label: 'Cancel', value: 'cancel' },
          { label: "Don't Save", value: 'discard', kind: 'danger' },
          { label: 'Save All', value: 'save', kind: 'primary' },
        ],
      });
      if (!value || value === 'cancel') return;
      if (value === 'save') {
        for (const t of dirty) if (!(await saveTab(t))) return;
      }
    }
  }
  try { await saveSession(); } catch {}
  window.api.closeReady();
}

// ── rare drifting spirit ──────────────────────────────────────

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function scheduleSpirit() {
  if (reduceMotion) return;
  const delay = 180000 + Math.random() * 240000; // every 3–7 minutes
  setTimeout(() => {
    if (settings.spooky_ambience) {
      const s = $('spirit');
      s.style.top = `${12 + Math.random() * 60}%`;
      s.classList.add('drift');
      s.addEventListener('animationend', () => s.classList.remove('drift'), { once: true });
    }
    scheduleSpirit();
  }, delay);
}

// ── welcome hero: live WebGL ectoplasm ghost ──────────────────
// A raw fragment shader (no three.js). It only runs while the welcome
// screen is showing, and draws a single still frame under reduced motion.

const HeroGhost = (() => {
  const FRAG = `precision mediump float;uniform vec2 r;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
float ghost(vec2 p){float head=length(p-vec2(0.,.18))-.4;
float body=max(abs(p.x)-.4,max(p.y-.18,-p.y-.52+.05*sin(p.x*17.+t*2.2)));return min(head,body);}
void main(){vec2 uv=(gl_FragCoord.xy*2.-r)/min(r.x,r.y)*1.25;uv.y-=.06*sin(t*.8);uv.x-=.03*sin(t*.5);
vec2 q=uv+.09*vec2(fbm(uv*3.+t*.3),fbm(uv*3.-t*.25))-.045;float d=ghost(q);
float smoke=fbm(uv*2.4+vec2(0.,-t*.35));float body=smoothstep(.02,-.07,d);
float rim=exp(-abs(d)*26.);float halo=exp(-max(d,0.)*4.5)*.32;
vec3 ice=vec3(.72,.70,1.);vec3 mint=vec3(.56,.89,.81);
vec3 col=mix(ice,mint,smoke*.7)*body*(.28+.7*smoke)+ice*rim*.85+ice*halo*.45;
vec2 e=vec2(abs(q.x)-.14,q.y-.15);float eye=smoothstep(.005,-.01,length(e*vec2(1.,.72))-.065);
col=mix(col,vec3(.035,.035,.06)*body,eye*body);
col+=ice*.12*smoothstep(.55,.92,fbm(uv*1.5+t*.1))*(1.-body);
float a=clamp(max(max(col.r,col.g),col.b),0.,1.);gl_FragColor=vec4(min(col,vec3(a)),a);}`;
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  let gl = null, uR = null, uT = null, raf = 0, running = false, failed = false;
  const t0 = performance.now();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function init() {
    if (gl || failed) return !!gl;
    const cv = $('hero-ghost');
    try {
      gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
      if (!gl) throw new Error('no webgl');
      const sh = (type, src) => {
        const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        return o;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      uR = gl.getUniformLocation(prog, 'r');
      uT = gl.getUniformLocation(prog, 't');
      gl.clearColor(0, 0, 0, 0);
      return true;
    } catch (err) {
      failed = true; gl = null;
      cv.hidden = true;           // the halo rings still show
      console.warn('Hero ghost disabled:', err.message);
      return false;
    }
  }

  function draw(t) {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform2f(uR, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform1f(uT, t);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function frame() {
    if (!running) return;
    draw((performance.now() - t0) / 1000);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    running = true;
    if (!init()) return;
    cancelAnimationFrame(raf);
    if (motion.matches) draw(3.0); else raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  motion.addEventListener('change', () => { if (running) start(); });
  // a minimised window has no reason to keep the GPU busy
  document.addEventListener('visibilitychange', () => {
    if (!$('welcome').classList.contains('show')) return;
    if (document.hidden) stop(); else start();
  });
  return { start, stop };
})();

// ── keyboard ──────────────────────────────────────────────────
// Window-level shortcuts are caught in the capture phase so they work no
// matter what has focus. Editing shortcuts are registered with Monaco in
// registerEditorKeys() so its own chords (Ctrl+K …) keep working.

let chordPending = false;
let cycling = false;
let cycleIndex = 0;

function keyId(e) {
  let k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.code && e.code.startsWith('Digit')) k = e.code.slice(5);
  if (e.code === 'Equal' || e.code === 'NumpadAdd') k = '=';
  if (e.code === 'Minus' || e.code === 'NumpadSubtract') k = '-';
  return (e.ctrlKey ? 'ctrl+' : '') + (e.altKey ? 'alt+' : '') + (e.shiftKey ? 'shift+' : '') + k;
}

const GLOBAL_KEYS = {
  'ctrl+n':            () => newUntitled(),
  'ctrl+o':            () => promptOpenFile(),
  'ctrl+shift+o':      () => promptOpenFolder(),
  'ctrl+s':            () => saveTab(activeTab()),
  'ctrl+shift+s':      () => saveTabAs(activeTab()),
  'ctrl+w':            () => activeId && closeTab(activeId),
  'ctrl+F4':           () => activeId && closeTab(activeId),
  'ctrl+shift+t':      () => reopenClosedTab(),
  'ctrl+p':            () => showGoto(),
  'ctrl+shift+p':      () => showPalette(),
  'ctrl+r':            () => activeTab() && showGoto('@'),
  'ctrl+g':            () => activeTab() && showGoto(':'),
  'ctrl+;':            () => activeTab() && showGoto('#'),
  'ctrl+shift+f':      () => showFindInFiles(),
  'ctrl+b':            () => toggleSidebar(),
  'ctrl+PageDown':     () => cycleTabs(1),
  'ctrl+PageUp':       () => cycleTabs(-1),
  'ctrl+Tab':          () => mruCycle(1),
  'ctrl+shift+Tab':    () => mruCycle(-1),
  'F11':               () => window.api.winFullscreen(),
  'shift+F11':         () => toggleDistractionFree(),
  'ctrl+=':            () => changeFontSize(1),
  'ctrl+shift+=':      () => changeFontSize(1),
  'ctrl+-':            () => changeFontSize(-1),
  'F4':                () => gotoResult(true),
  'shift+F4':          () => gotoResult(false),
  'alt+z':             () => toggleSetting('word_wrap'),
};
for (let i = 1; i <= 9; i++) {
  GLOBAL_KEYS[`alt+${i}`] = () => { const t = i === 9 ? tabs[tabs.length - 1] : tabs[i - 1]; if (t) switchTab(t.id); };
}

function cycleTabs(dir) {
  if (!tabs.length) return;
  const i = tabs.findIndex(t => t.id === activeId);
  switchTab(tabs[(i + dir + tabs.length) % tabs.length].id);
}

// Ctrl+Tab walks the most-recently-used stack while Ctrl is held; the
// landing tab only moves to the top of the stack once Ctrl is released.
function mruCycle(dir) {
  if (tabs.length < 2) return;
  if (!cycling) { cycling = true; cycleIndex = 0; }
  cycleIndex = (cycleIndex + dir + state.mru.length) % state.mru.length;
  switchTab(state.mru[cycleIndex], { noMru: true });
}

document.addEventListener('keyup', e => {
  if (e.key === 'Control' && cycling) { cycling = false; touchMru(activeId); }
});

document.addEventListener('keydown', e => {
  if (dialogOpen) return;
  if (chordPending) { chordPending = false; return; }   // second half of a Monaco chord
  const id = keyId(e);
  if (id === 'ctrl+k') { chordPending = editor && editor.hasTextFocus(); return; }
  if (QuickPanel.isOpen()) {
    if (id === 'ctrl+p' || id === 'ctrl+shift+p') { e.preventDefault(); QuickPanel.close(true); GLOBAL_KEYS[id](); }
    return;
  }
  if (e.key === 'Escape' && !$('fif').hidden) { e.preventDefault(); hideFindInFiles(); return; }
  if (e.key === 'Escape' && document.body.classList.contains('distraction-free') && !editor.hasTextFocus()) { toggleDistractionFree(); return; }
  const fn = GLOBAL_KEYS[id];
  if (fn) { e.preventDefault(); e.stopPropagation(); fn(); }
}, true);

function registerEditorKeys(monaco) {
  const { KeyMod: M, KeyCode: K } = monaco;
  const C = M.CtrlCmd, S = M.Shift, A = M.Alt;
  const chord = (a, b) => M.chord(a, b);

  // Sublime's bindings for built-in Monaco actions (later rules win)
  if (monaco.editor.addKeybindingRules) monaco.editor.addKeybindingRules([
    { keybinding: C | S | K.KeyD,          command: 'editor.action.copyLinesDownAction' },
    { keybinding: C | S | K.UpArrow,       command: 'editor.action.moveLinesUpAction' },
    { keybinding: C | S | K.DownArrow,     command: 'editor.action.moveLinesDownAction' },
    { keybinding: C | S | K.KeyJ,          command: 'editor.action.joinLines' },
    { keybinding: C | S | K.KeyL,          command: 'editor.action.insertCursorAtEndOfEachLineSelected' },
    { keybinding: A | K.F3,                command: 'editor.action.selectHighlights' },
    { keybinding: C | K.KeyM,              command: 'editor.action.jumpToBracket' },
    { keybinding: C | S | K.KeyM,          command: 'editor.action.selectToBracket' },
    { keybinding: C | S | K.KeyA,          command: 'editor.action.smartSelect.expand' },
    { keybinding: C | S | K.Space,         command: 'editor.action.smartSelect.expand' },
    { keybinding: C | S | K.Slash,         command: 'editor.action.blockComment' },
    { keybinding: C | A | K.UpArrow,       command: 'editor.action.insertCursorAbove' },
    { keybinding: C | A | K.DownArrow,     command: 'editor.action.insertCursorBelow' },
    { keybinding: C | K.KeyT,              command: 'editor.action.transposeLetters' },
    { keybinding: K.F9,                    command: 'editor.action.sortLinesAscending' },
    { keybinding: C | K.KeyE,              command: 'actions.findWithSelection' },
    { keybinding: chord(C | K.KeyK, C | K.KeyU), command: 'editor.action.transformToUppercase' },
    { keybinding: chord(C | K.KeyK, C | K.KeyL), command: 'editor.action.transformToLowercase' },
    { keybinding: chord(C | K.KeyK, C | K.Digit0), command: 'editor.unfoldAll' },
  ]);

  const action = (id, label, keybindings, run, extra = {}) =>
    editor.addAction({ id: 'specter.' + id, label, keybindings, run, ...extra });

  action('toggleBookmark', 'Toggle Bookmark', [C | K.F2], toggleBookmark);
  action('nextBookmark', 'Next Bookmark', [K.F2], () => gotoBookmark(true));
  action('prevBookmark', 'Previous Bookmark', [S | K.F2], () => gotoBookmark(false));
  action('clearBookmarks', 'Clear Bookmarks', [C | S | K.F2], () => setBookmarks(activeTab(), []));
  action('selectBookmarks', 'Select All Bookmarks', [A | K.F2], selectAllBookmarks);
  action('nextModification', 'Next Modification', [C | K.Period], () => gotoModification(true));
  action('prevModification', 'Previous Modification', [C | K.Comma], () => gotoModification(false));
  action('revertHunk', 'Revert Diff Hunk', [chord(C | K.KeyK, C | K.KeyZ)], revertHunk,
         { contextMenuGroupId: '9_specter', contextMenuOrder: 1 });
  action('pasteHistory', 'Paste from History', [chord(C | K.KeyK, C | K.KeyV)], pasteFromHistory);
  action('toggleSidebar', 'Toggle Side Bar', [chord(C | K.KeyK, C | K.KeyB)], toggleSidebar);
  action('showAtCenter', 'Show at Center', [chord(C | K.KeyK, C | K.KeyC)],
         () => editor.revealLineInCenter(editor.getPosition().lineNumber));

  action('copyPath', 'Copy File Path', [], () => hasFile() && copyText(activeTab().filePath, 'Path copied.'),
         { contextMenuGroupId: '9_specter', contextMenuOrder: 2 });
  action('revealSidebar', 'Reveal in Side Bar', [], () => hasFile() && revealInSidebar(activeTab().filePath),
         { contextMenuGroupId: '9_specter', contextMenuOrder: 3 });
  action('openFolder', 'Open Containing Folder…', [], () => hasFile() && window.api.reveal(activeTab().filePath),
         { contextMenuGroupId: '9_specter', contextMenuOrder: 4 });
}

// ── drag and drop ─────────────────────────────────────────────

document.addEventListener('dragover', e => { if (!dragTabId) e.preventDefault(); });
document.addEventListener('drop', async e => {
  if (dragTabId) return;
  e.preventDefault();
  for (const file of e.dataTransfer.files) {
    const p = window.api.pathForFile(file);
    if (p) await openPath(p);
  }
});

// ── boot ──────────────────────────────────────────────────────

require.config({ paths: { vs: '../node_modules/monaco-editor/min/vs' } });

require(['vs/editor/editor.main'], async function(monaco) {
  monacoRef = monaco;

  // ── define Specter theme ──────────────────────────────────
  monaco.editor.defineTheme('specter', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '',                    foreground: 'E6E4F2', background: '0E0F16' },
      { token: 'comment',             foreground: '7A7694', fontStyle: 'italic' },
      { token: 'keyword',             foreground: 'B8B2FF' },
      { token: 'keyword.operator',    foreground: 'A9A6BF' },
      { token: 'string',              foreground: 'F2C6A0' },
      { token: 'string.escape',       foreground: 'E7A8FF' },
      { token: 'number',              foreground: 'E7A8FF' },
      { token: 'regexp',              foreground: 'F2A0B4' },
      { token: 'type',                foreground: 'E7A8FF' },
      { token: 'type.identifier',     foreground: 'E7A8FF' },
      { token: 'class',               foreground: 'E7A8FF' },
      { token: 'function',            foreground: '8FE3CF' },
      { token: 'identifier',          foreground: 'E6E4F2' },
      { token: 'variable',            foreground: 'E6E4F2' },
      { token: 'variable.predefined', foreground: '8FE3CF' },
      { token: 'constant',            foreground: 'E7A8FF' },
      { token: 'tag',                 foreground: 'B8B2FF' },
      { token: 'attribute.name',      foreground: '8FE3CF' },
      { token: 'attribute.value',     foreground: 'F2C6A0' },
      { token: 'delimiter',           foreground: 'A9A6BF' },
      { token: 'delimiter.html',      foreground: '8E8BA6' },
      { token: 'metatag',             foreground: 'F2A0B4' },
      { token: 'operator',            foreground: 'A9A6BF' },
      { token: 'fr-header',           foreground: '7A7694', fontStyle: 'italic' },
      { token: 'fr-file',             foreground: 'B8B2FF' },
      { token: 'fr-lineno',           foreground: '8E8BA6' },
    ],
    colors: {
      'editor.background':                    '#0E0F16',
      'editor.foreground':                    '#E6E4F2',
      'editor.lineHighlightBackground':       '#B8B2FF0F',
      'editor.lineHighlightBorder':           '#00000000',
      'editor.selectionBackground':           '#B8B2FF33',
      'editor.inactiveSelectionBackground':   '#B8B2FF1A',
      'editor.selectionHighlightBackground':  '#B8B2FF1F',
      'editor.wordHighlightBackground':       '#B8B2FF1A',
      'editor.wordHighlightStrongBackground': '#B8B2FF26',
      'editorLineNumber.foreground':          '#4C4A63',
      'editorLineNumber.activeForeground':    '#ECEAF6',
      'editorCursor.foreground':              '#B8B2FF',
      'editor.findMatchBackground':           '#F2C6A055',
      'editor.findMatchHighlightBackground':  '#F2C6A026',
      'editorBracketMatch.background':        '#B8B2FF22',
      'editorBracketMatch.border':            '#B8B2FF66',
      'editorBracketHighlight.foreground1':   '#B8B2FF',
      'editorBracketHighlight.foreground2':   '#8FE3CF',
      'editorBracketHighlight.foreground3':   '#F2C6A0',
      'editorGutter.background':              '#0E0F16',
      'editorIndentGuide.background1':        '#FFFFFF0D',
      'editorIndentGuide.activeBackground1':  '#B8B2FF40',
      'editorRuler.foreground':               '#FFFFFF10',
      'editorWhitespace.foreground':          '#FFFFFF1A',
      'editorOverviewRuler.border':           '#00000000',
      'editorStickyScroll.background':        '#0E0F16',
      'editorStickyScrollHover.background':   '#16172080',
      'editorWidget.background':              '#161622',
      'editorWidget.border':                  '#B8B2FF38',
      'editorSuggestWidget.background':       '#161622',
      'editorSuggestWidget.border':           '#B8B2FF38',
      'editorSuggestWidget.foreground':       '#E6E4F2',
      'editorSuggestWidget.highlightForeground': '#B8B2FF',
      'editorSuggestWidget.selectedBackground':  '#B8B2FF1F',
      'editorHoverWidget.background':         '#161622',
      'editorHoverWidget.border':             '#B8B2FF38',
      'input.background':                     '#0A0B10',
      'input.foreground':                     '#E6E4F2',
      'input.border':                         '#FFFFFF1A',
      'inputOption.activeBorder':             '#B8B2FF',
      'inputOption.activeBackground':         '#B8B2FF26',
      'focusBorder':                          '#B8B2FF60',
      'scrollbar.shadow':                     '#00000000',
      'scrollbarSlider.background':           '#FFFFFF12',
      'scrollbarSlider.hoverBackground':      '#B8B2FF30',
      'scrollbarSlider.activeBackground':     '#B8B2FF45',
      'minimap.background':                   '#0E0F16',
      'minimapSlider.background':             '#FFFFFF0D',
      'peekView.border':                      '#B8B2FF38',
      'peekViewEditor.background':            '#161622',
      'peekViewResult.background':            '#0E0F16',
      'menu.background':                      '#161622',
      'menu.foreground':                      '#E6E4F2',
      'menu.selectionBackground':             '#B8B2FF1F',
      'menu.selectionForeground':             '#ECEAF6',
      'menu.separatorBackground':             '#FFFFFF10',
    },
  });

  // Find Results buffer, highlighted like Sublime's
  monaco.languages.register({ id: 'specter-find-results' });
  monaco.languages.setMonarchTokensProvider('specter-find-results', {
    tokenizer: { root: [
      [/^Searching .*$/, 'fr-header'],
      [/^\d+ match.*$/, 'fr-header'],
      [/^\S.*:$/, 'fr-file'],
      [/^\s+\d+:/, 'fr-lineno'],
    ] },
  });

  // ── create editor ─────────────────────────────────────────
  editor = monaco.editor.create($('monaco-wrap'), {
    theme:                 'specter',
    model:                 null,
    fontFamily:            "'JetBrains Mono', 'Consolas', 'Courier New', monospace",
    fontSize:              14,
    lineHeight:            24,
    fontLigatures:         true,
    minimap:               { enabled: true, renderCharacters: false, showSlider: 'mouseover', scale: 1 },
    overviewRulerBorder:   false,
    hideCursorInOverviewRuler: true,
    scrollbar:             { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, useShadows: false },
    scrollBeyondLastLine:  false,
    renderWhitespace:      'selection',
    renderLineHighlight:   'all',
    cursorBlinking:        'phase',
    cursorSmoothCaretAnimation: 'on',
    cursorStyle:           'line',
    smoothScrolling:       true,
    mouseWheelZoom:        true,
    automaticLayout:       true,
    padding:               { top: 14, bottom: 14 },
    wordWrap:              'off',
    folding:               true,
    showFoldingControls:   'mouseover',
    glyphMargin:           true,
    lineDecorationsWidth:  8,
    bracketPairColorization: { enabled: true },
    guides:                { bracketPairs: true, indentation: true },
    stickyScroll:          { enabled: true },
    multiCursorModifier:   'ctrlCmd',
    occurrencesHighlight:  'singleFile',
    fixedOverflowWidgets:  true,
  });

  editor.onDidChangeCursorSelection(updateStatus);
  editor.onDidChangeModelOptions(updateStatus);
  editor.onDidChangeModelLanguage(updateStatus);

  // Find Results: double-click or Enter jumps to the match
  editor.onMouseDown(e => {
    const tab = activeTab();
    if (tab && tab.kind === 'results' && e.event.detail === 2 && e.target.position) {
      openResultAt(tab, e.target.position.lineNumber);
    }
  });
  editor.onKeyDown(e => {
    const tab = activeTab();
    if (tab && tab.kind === 'results' && e.keyCode === monaco.KeyCode.Enter) {
      e.preventDefault();
      openResultAt(tab, editor.getPosition().lineNumber);
    }
  });

  $('monaco-wrap').addEventListener('copy', captureClipboard, true);
  $('monaco-wrap').addEventListener('cut',  captureClipboard, true);

  registerEditorKeys(monaco);
  registerCommands();
  QuickPanel.init();
  initSidebarResize();

  // ── wire DOM events ───────────────────────────────────────
  $('btn-min').addEventListener('click', () => window.api.winMinimize());
  $('btn-max').addEventListener('click', () => window.api.winMaximize());
  $('btn-cls').addEventListener('click', () => window.api.winClose());
  $('btn-palette').addEventListener('click', showPalette);
  $('titlebar-center').addEventListener('click', () => showGoto());
  $('titlebar').addEventListener('dblclick', e => { if (!e.target.closest('button')) window.api.winMaximize(); });

  $('btn-newtab').addEventListener('click', newUntitled);
  $('tabbar').addEventListener('dblclick', e => { if (e.target === $('tabbar') || e.target === $('tabs')) newUntitled(); });

  $('btn-sidebar-toggle').addEventListener('click', toggleSidebar);
  $('rail-search').addEventListener('click',    () => showFindInFiles());
  $('rail-bookmarks').addEventListener('click', showBookmarks);
  $('rail-settings').addEventListener('click',  () => openPath(settingsPath));
  // keep the Explorer rail button in step with the sidebar, however it was toggled
  const syncRail = () => {
    const shown = !$('sidebar').classList.contains('hidden');
    $('btn-sidebar-toggle').classList.toggle('active', shown);
    $('btn-sidebar-toggle').setAttribute('aria-pressed', shown);
  };
  new MutationObserver(syncRail).observe($('sidebar'), { attributes: true, attributeFilter: ['class'] });
  syncRail();
  $('btn-open-folder').addEventListener('click',   promptOpenFolder);
  $('btn-open-folder-2').addEventListener('click', promptOpenFolder);
  $('btn-refresh-tree').addEventListener('click',  () => { state.folderFiles = null; renderTree(); });
  $('wbtn-new').addEventListener('click',          newUntitled);
  $('wbtn-open').addEventListener('click',         promptOpenFile);
  $('wbtn-folder').addEventListener('click',       promptOpenFolder);

  $('s-indent').addEventListener('click', pickIndentation);
  $('s-eol').addEventListener('click',    pickEolMenu);
  $('s-enc').addEventListener('click',    pickEncoding);
  $('s-lang').addEventListener('click',   pickSyntax);

  // Find in Files panel
  $('fif').addEventListener('submit', e => { e.preventDefault(); runFindInFiles(); });
  $('fif-close').addEventListener('click', hideFindInFiles);
  const toggles = { 'fif-regex': 'regex', 'fif-case': 'caseSensitive', 'fif-word': 'wholeWord' };
  const syncToggles = () => { for (const [id, key] of Object.entries(toggles)) $(id).setAttribute('aria-pressed', state.fif[key]); };
  for (const [id, key] of Object.entries(toggles)) {
    $(id).addEventListener('click', () => { state.fif[key] = !state.fif[key]; syncToggles(); scheduleSessionSave(); });
  }
  $('fif').addEventListener('keydown', e => {
    const k = { r: 'fif-regex', c: 'fif-case', w: 'fif-word' }[e.altKey && e.key.toLowerCase()];
    if (k) { e.preventDefault(); $(k).click(); }
  });

  // IPC from main
  window.api.onOpenPaths(paths => paths.forEach(p => openPath(p)));
  window.api.onFileChanged(onFileChanged);
  window.api.onFolderChanged(() => { state.folderFiles = null; renderTree(); });
  window.api.onBeforeClose(onBeforeClose);
  window.api.onWinState(s => {
    document.body.classList.toggle('fullscreen', s.fullscreen);
    if (!s.fullscreen && document.body.classList.contains('distraction-free')) {
      document.body.classList.remove('distraction-free');
      applySettings();
    }
  });
  window.api.onWinBlur(() => {
    if (settings.save_on_focus_lost) tabs.filter(t => t.filePath && isDirty(t)).forEach(saveTab);
    saveSession();
  });

  // initial state
  await loadSettings();
  await restoreSession();
  for (const p of await window.api.startupFiles()) await openPath(p);
  syncVisible();
  syncToggles();
  applySettings();
  updateTitle();
  if (settings.spooky_ambience) setMood(pick(MOODS));
  startMoods();
  scheduleSpirit();
});
