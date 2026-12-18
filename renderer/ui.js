// ── SPECTER ui widgets: dialog, context menu, quick panel ────
// Plain DOM widgets with no editor knowledge; renderer.js drives them.

const $ = id => document.getElementById(id);

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// ── dialog ────────────────────────────────────────────────────
// showDialog({ title, message, buttons: [{ label, value, kind }], input })
// resolves with { value, text }. Escape resolves value null; Enter picks the
// button marked kind 'primary' (or the last one).

let dialogOpen = false;

function showDialog({ title, message, buttons, input }) {
  return new Promise(resolve => {
    dialogOpen = true;
    const backdrop = $('modal-backdrop');
    const btnRow   = $('modal-btns');
    const inputEl  = $('modal-input');
    $('modal-title').textContent = title;
    $('modal-msg').textContent   = message || '';
    $('modal-msg').hidden = !message;
    btnRow.innerHTML = '';

    const prevFocus = document.activeElement;
    const done = value => {
      backdrop.hidden = true;
      dialogOpen = false;
      document.removeEventListener('keydown', onKey, true);
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      resolve({ value, text: inputEl.value });
    };

    const els = buttons.map(b => {
      const el = document.createElement('button');
      el.className = 'ghost-btn modal-btn' + (b.kind === 'danger' ? ' modal-btn-danger' : '') + (b.kind === 'primary' ? ' modal-btn-primary' : '');
      el.textContent = b.label;
      el.addEventListener('click', () => done(b.value));
      btnRow.appendChild(el);
      return el;
    });
    const primary = buttons.findIndex(b => b.kind === 'primary');

    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); return; }
      if (e.key === 'Enter' && (e.target === inputEl || !e.target.closest('.modal-btns'))) {
        e.preventDefault(); e.stopPropagation();
        done(buttons[primary >= 0 ? primary : buttons.length - 1].value);
        return;
      }
      if (e.key === 'Tab') return;
      // keep editor/global shortcuts from firing behind the dialog
      if (e.ctrlKey || e.altKey || e.key.startsWith('F')) e.stopPropagation();
    };
    document.addEventListener('keydown', onKey, true);

    backdrop.hidden = false;
    if (input) {
      inputEl.hidden = false;
      inputEl.value = input.value || '';
      inputEl.focus();
      const [s, end] = input.select || [0, inputEl.value.length];
      inputEl.setSelectionRange(s, end);
    } else {
      inputEl.hidden = true;
      (els[primary >= 0 ? primary : 0] || els[0]).focus();
    }
  });
}

// ── context menu ──────────────────────────────────────────────
// showContextMenu(x, y, items) — items: { label, hint, run, disabled } or '-'

let ctxCleanup = null;

function hideContextMenu() {
  if (ctxCleanup) { ctxCleanup(); ctxCleanup = null; }
}

function showContextMenu(x, y, items) {
  hideContextMenu();
  const menu = $('ctxmenu');
  menu.innerHTML = '';
  const buttons = [];
  for (const item of items) {
    if (item === '-') {
      const sep = document.createElement('div');
      sep.className = 'ctx-sep';
      menu.appendChild(sep);
      continue;
    }
    const el = document.createElement('button');
    el.className = 'ctx-item';
    el.setAttribute('role', 'menuitem');
    el.disabled = !!item.disabled;
    el.innerHTML = `<span>${escapeHtml(item.label)}</span>` + (item.hint ? `<span class="ctx-hint">${escapeHtml(item.hint)}</span>` : '');
    el.addEventListener('click', () => { hideContextMenu(); item.run(); });
    el.addEventListener('mouseenter', () => el.focus());
    menu.appendChild(el);
    if (!item.disabled) buttons.push(el);
  }
  menu.hidden = false;
  const r = menu.getBoundingClientRect();
  menu.style.left = Math.min(x, window.innerWidth  - r.width  - 6) + 'px';
  menu.style.top  = Math.min(y, window.innerHeight - r.height - 6) + 'px';

  const onDown = e => { if (!menu.contains(e.target)) hideContextMenu(); };
  const onKey = e => {
    const i = buttons.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideContextMenu(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); buttons[(i + 1) % buttons.length].focus(); }
    else if (e.key === 'ArrowUp')   { e.preventDefault(); e.stopPropagation(); buttons[(i - 1 + buttons.length) % buttons.length].focus(); }
  };
  setTimeout(() => document.addEventListener('mousedown', onDown, true), 0);
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('blur', hideContextMenu);
  ctxCleanup = () => {
    menu.hidden = true;
    document.removeEventListener('mousedown', onDown, true);
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('blur', hideContextMenu);
  };
  if (buttons[0]) buttons[0].focus();
}

// ── quick panel ───────────────────────────────────────────────
// QuickPanel.show({
//   placeholder, value,
//   items(query) → array | Promise<array>   item: { label, labelHtml, detail,
//                                                    detailHtml, hint, kind }
//   onSelect(item, query)   highlighted item changed (live preview)
//   onAccept(item, query)
//   onCancel()
// })

const QuickPanel = (() => {
  let cfg = null;
  let items = [];
  let sel = 0;
  let token = 0;
  let selectTimer = null;

  const backdrop = () => $('overlay-backdrop');
  const input    = () => $('overlay-input');
  const list     = () => $('overlay-list');

  function isOpen() { return !!cfg; }

  function show(config) {
    if (cfg) close(false);
    cfg = config;
    backdrop().hidden = false;
    $('overlay').classList.toggle('overlay-wide', !!config.wide);
    input().placeholder = config.placeholder || '';
    input().value = config.value || '';
    input().focus();
    if (config.selectValue === false) {
      const n = input().value.length;
      input().setSelectionRange(n, n);
    } else {
      input().select();
    }
    refresh();
  }

  async function refresh() {
    if (!cfg) return;
    const my = ++token;
    const query = input().value;
    let result = cfg.items(query);
    if (result && typeof result.then === 'function') result = await result;
    if (my !== token || !cfg) return;
    items = result || [];
    sel = 0;
    render();
    notifySelect();
  }

  function render() {
    const el = list();
    el.innerHTML = '';
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'ql-empty';
      empty.textContent = cfg.emptyText || 'Nothing stirs here…';
      el.appendChild(empty);
      return;
    }
    items.forEach((it, i) => {
      const row = document.createElement('div');
      row.className = 'ql-item' + (i === sel ? ' sel' : '');
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', i === sel);
      row.innerHTML =
        (it.icon ? `<span class="ql-icon">${typeof dotHtml === 'function' && (it.icon === 'dir' || it.icon[0] === '#') ? dotHtml(it.icon) : escapeHtml(it.icon)}</span>` : '') +
        `<span class="ql-text"><span class="ql-label">${it.labelHtml || escapeHtml(it.label)}</span>` +
        (it.detail || it.detailHtml ? `<span class="ql-detail">${it.detailHtml || escapeHtml(it.detail)}</span>` : '') +
        `</span>` +
        (it.hint ? `<span class="ql-hint">${escapeHtml(it.hint)}</span>` : '');
      row.addEventListener('mousedown', e => { e.preventDefault(); sel = i; accept(); });
      el.appendChild(row);
    });
  }

  function move(delta) {
    if (!items.length) return;
    sel = Math.max(0, Math.min(items.length - 1, sel + delta));
    const rows = list().children;
    for (let i = 0; i < rows.length; i++) {
      rows[i].classList.toggle('sel', i === sel);
      rows[i].setAttribute('aria-selected', i === sel);
    }
    rows[sel].scrollIntoView({ block: 'nearest' });
    notifySelect();
  }

  function notifySelect() {
    if (!cfg || !cfg.onSelect) return;
    clearTimeout(selectTimer);
    const it = items[sel], q = input().value, c = cfg;
    selectTimer = setTimeout(() => { if (cfg === c) c.onSelect(it, q); }, 40);
  }

  function accept() {
    if (!cfg) return;
    const c = cfg, it = items[sel], q = input().value;
    close(false);
    if (c.onAccept) c.onAccept(it, q);
  }

  function close(cancelled = true) {
    if (!cfg) return;
    const c = cfg;
    cfg = null;
    clearTimeout(selectTimer);
    backdrop().hidden = true;
    list().innerHTML = '';
    if (cancelled && c.onCancel) c.onCancel();
  }

  function init() {
    input().addEventListener('input', refresh);
    input().addEventListener('keydown', e => {
      if (!cfg) return;
      const page = Math.max(1, Math.floor(list().clientHeight / 44));
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'PageDown') { e.preventDefault(); move(page); }
      else if (e.key === 'PageUp') { e.preventDefault(); move(-page); }
      else if (e.key === 'Enter') { e.preventDefault(); accept(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    });
    backdrop().addEventListener('mousedown', e => { if (e.target === backdrop()) close(true); });
  }

  return { show, close, isOpen, refresh, init, get input() { return input(); } };
})();

// Resolves with the chosen item, or null when dismissed.
function quickPick(entries, { placeholder, value } = {}) {
  return new Promise(resolve => {
    QuickPanel.show({
      placeholder, value,
      items: q => {
        if (!q) return entries;
        return entries
          .map(e => ({ e, m: fuzzyMatch(q, e.label) }))
          .filter(x => x.m)
          .sort((a, b) => b.m.score - a.m.score)
          .map(x => ({ ...x.e, labelHtml: highlightMatches(x.e.label, x.m.indices) }));
      },
      onAccept: it => resolve(it || null),
      onCancel: () => resolve(null),
    });
  });
}
