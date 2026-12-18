// Captures screenshots of the renderer for visual checks without showing a
// window, and drives the main features so renderer errors surface.
// Run: npx electron build/screenshot.js <outdir>
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

app.disableHardwareAcceleration();
const outDir = path.resolve(process.argv[2] || __dirname);
// throwaway profile so the real session/preferences are never touched
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'specter-shot-')));
process.env.SPECTER_HEADLESS = '1';
require('../main.js');

const wait = ms => new Promise(r => setTimeout(r, ms));

app.whenReady().then(async () => {
  await wait(300);
  const win = BrowserWindow.getAllWindows()[0];
  const errors = [];
  win.webContents.on('console-message', e => {
    if (e.level === 'warning' || e.level === 'error') errors.push(`${e.message} (${path.basename(e.sourceId || '')}:${e.lineNumber})`);
  });
  win.webContents.on('preload-error', (_e, _p, err) => errors.push('preload: ' + err.message));
  const js = code => win.webContents.executeJavaScript(code);
  const shot = async name => {
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(outDir, `shot-${name}.png`), img.toPNG());
  };
  try {
    // Electron 45 can finish loading before we get here: only wait if it hasn't
    if (win.webContents.isLoading() || win.webContents.getURL() === '') {
      await new Promise(r => win.webContents.once('did-finish-load', r));
    }
    console.log('page loaded');
    await wait(2500);
    await shot('welcome');

    // security: the page may not open windows or navigate anywhere else
    const startUrl = win.webContents.getURL();
    const probe = code => Promise.race([js(code).catch(e => 'threw: ' + e.message), wait(1500).then(() => 'timeout')]);
    const popup = await probe(`String(window.open('about:blank'))`);
    await probe(`setTimeout(() => { location.href = 'file:///C:/'; }, 0); 'sent'`);
    await wait(600);
    console.log('security:', JSON.stringify({
      popupResult: popup,
      windows: BrowserWindow.getAllWindows().length,
      stayedOnEditor: win.webContents.getURL() === startUrl,
      nodeInPage: await probe(`typeof process !== 'undefined' && !!process.versions && !!process.versions.node`),
    }));

    const root = path.join(__dirname, '..').replace(/\\/g, '\\\\');
    await js(`(async () => {
      await openFolder('${root}');
      state.expanded.add('${root}\\\\renderer'); await renderTree();
      const t = createTab({ filePath: 'C:\\\\haunt\\\\spellbook.js', savedText:
        "// summoning ritual\\nconst spirits = ['banshee', 'wraith', 'poltergeist'];\\n\\nfunction summon(name) {\\n  if (!spirits.includes(name)) {\\n    throw new Error(name + ' does not haunt these halls');\\n  }\\n  return { name, ectoplasm: Math.random() };\\n}\\n\\nclass Crypt {\\n  open(key) {\\n    return key === 'bone';\\n  }\\n}\\n\\nconst ghost = summon('wraith');\\nconsole.log(ghost.name + ' has risen');\\n" });
      // edits for the mini diff: modify line 2, add after 9, delete line 13
      t.model.applyEdits([
        { range: new monacoRef.Range(2, 18, 2, 27), text: 'lich' },
        { range: new monacoRef.Range(10, 1, 10, 1), text: '// a new omen\\n' },
        { range: new monacoRef.Range(13, 1, 14, 1), text: '' },
      ]);
      computeMiniDiff(t);
      editor.setPosition({ lineNumber: 4, column: 1 }); toggleBookmark();
      editor.setPosition({ lineNumber: 17, column: 1 }); toggleBookmark();
      editor.setSelection(new monacoRef.Selection(4, 10, 4, 16));
      await openPath('${root}\\\\renderer\\\\ui.js', { preview: true, focus: false });
      switchTab(t.id);
      return [tabs.length, t.hunks.map(h => h.type).join(','), isDirty(t), bookmarkLines(t).join(',')];
    })()`).then(r => console.log('editor state:', JSON.stringify(r)));
    await wait(900);
    await shot('editor');

    await js(`showPalette(); QuickPanel.input.value = 'toggle'; QuickPanel.refresh(); null`);
    await wait(500);
    await shot('palette');
    await js(`QuickPanel.close(true); null`);

    await js(`showGoto(); QuickPanel.input.value = 'rend'; QuickPanel.refresh(); null`);
    await wait(800);
    await shot('goto');
    console.log('goto items:', await js(`[...document.querySelectorAll('.ql-item .ql-detail')].slice(0,4).map(e => e.textContent).join(' | ')`));
    await js(`QuickPanel.close(true); null`);
    await wait(300);

    await js(`showGoto('@'); null`);
    await wait(500);
    console.log('symbols:', await js(`[...document.querySelectorAll('.ql-item .ql-label')].map(e => e.textContent).join(', ')`));
    await js(`QuickPanel.close(true); null`);

    await js(`(async () => {
      showFindInFiles('${root}\\\\renderer');
      $('fif-query').value = 'showGoto';
      await runFindInFiles();
    })()`);
    await wait(900);
    await shot('find-results');
    console.log('results tab:', await js(`activeTab().name + ' / ' + activeTab().resultLines.length + ' hits'`));

    // save, external change, revert hunk on a real file
    const tmpFile = path.join(app.getPath('userData'), 'omen.txt');
    fs.writeFileSync(tmpFile, 'one\r\ntwo\r\nthree\r\n');
    const tf = tmpFile.replace(/\\/g, '\\\\');
    console.log('save/watch:', await js(`(async () => {
      const t = await openPath('${tf}');
      const out = [t.model.getEOL() === '\\r\\n' ? 'crlf' : 'lf'];
      t.model.applyEdits([{ range: new monacoRef.Range(2, 1, 2, 4), text: 'TWO' }]);
      out.push('dirty=' + isDirty(t));
      editor.setPosition({ lineNumber: 2, column: 1 }); revertHunk(); computeMiniDiff(t);
      out.push('reverted=' + !isDirty(t));
      t.model.applyEdits([{ range: new monacoRef.Range(1, 1, 1, 1), text: 'zero ' }]);
      await saveTab(t);
      out.push('saved=' + !isDirty(t));
      return out.join(' ');
    })()`));
    console.log('on disk:', JSON.stringify(fs.readFileSync(tmpFile, 'utf-8')));
    fs.writeFileSync(tmpFile, 'rewritten by another spirit\r\n');
    await wait(1200);
    console.log('reloaded:', await js(`JSON.stringify(tabs.find(t => t.name === 'omen.txt').model.getValue())`));
    await js(`closeTab(tabs.find(t => t.name === 'omen.txt').id); null`);

    await js(`tabContextMenu(tabs[0], 300, 120); null`);
    await wait(300);
    await shot('tab-menu');
    await js(`hideContextMenu(); null`);

    await js(`switchTab(tabs[0].id); closeTab(tabs[0].id); null`);
    await wait(600);
    await shot('modal');
    await js(`document.querySelector('#modal-btns button').click(); null`);

    // hot exit: unsaved edits and open tabs survive a restart
    await js(`saveSession()`);
    win.webContents.reload();
    // Electron 45 can finish loading before we get here: only wait if it hasn't
    if (win.webContents.isLoading() || win.webContents.getURL() === '') {
      await new Promise(r => win.webContents.once('did-finish-load', r));
    }
    console.log('page loaded');
    await wait(2500);
    console.log('after restart:', await js(`JSON.stringify(tabs.map(t => [t.name, isDirty(t), t.hunks.length, bookmarkLines(t).join(' ')]))`),
                '| folder:', await js(`state.folder && basename(state.folder)`));
    await shot('restored');
    console.log(errors.length ? 'RENDERER ERRORS:\n  ' + errors.join('\n  ') : 'no renderer errors');
    console.log('screenshots written to ' + outDir);
    app.exit(errors.length ? 2 : 0);
  } catch (err) {
    console.error(err);
    console.log(errors.join('\n'));
    app.exit(1);
  }
});
