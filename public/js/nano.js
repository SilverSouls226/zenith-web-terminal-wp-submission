/**
 * ZENITH Nano Editor + localStorage File System
 * FS object is globally available for terminal commands
 */

// ============================================================
//  FILE SYSTEM (localStorage)
// ============================================================
const FS = {
  _key: 'zenith_files',

  _read() {
    const key = window.Auth ? Auth.getUserKey(this._key) : this._key;
    try { return JSON.parse(localStorage.getItem(key) || '{}'); }
    catch { return {}; }
  },

  _write(files) {
    const key = window.Auth ? Auth.getUserKey(this._key) : this._key;
    localStorage.setItem(key, JSON.stringify(files));
  },

  ls() {
    return Object.keys(this._read());
  },

  exists(name) {
    return Object.prototype.hasOwnProperty.call(this._read(), name);
  },

  touch(name) {
    const files = this._read();
    if (!files[name]) files[name] = '';
    this._write(files);
  },

  cat(name) {
    const files = this._read();
    return this.exists(name) ? files[name] : null;
  },

  write(name, content) {
    const files = this._read();
    files[name] = content;
    this._write(files);
  },

  rm(name) {
    const files = this._read();
    if (!this.exists(name)) return false;
    delete files[name];
    this._write(files);
    return true;
  },
};

// ============================================================
//  NANO EDITOR UI
// ============================================================
const NanoEditor = (() => {
  let currentFile = null;
  let initialized = false;

  function open(filename) {
    currentFile = filename;
    const editorEl  = document.getElementById('nano-editor');
    const titleEl   = document.getElementById('nano-filename');
    const textarea  = document.getElementById('nano-textarea');
    const lineCount = document.getElementById('nano-line-count');
    if (!editorEl || !textarea) return;

    if (!FS.exists(filename)) FS.touch(filename);
    const content = FS.cat(filename) || '';

    titleEl.textContent = filename;
    textarea.value = content;
    updateLineCount(content);

    setStatus('Ctrl+S Save  │  Ctrl+X Exit  │  ESC Close');

    editorEl.classList.remove('nano-hidden');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      editorEl.classList.add('nano-visible');
      textarea.focus();
      textarea.setSelectionRange(textarea.value.length, textarea.value.length);
    }));
  }

  function save() {
    if (!currentFile) return;
    const textarea = document.getElementById('nano-textarea');
    if (!textarea) return;
    FS.write(currentFile, textarea.value);
    setStatus('✓ FILE SAVED — ' + currentFile);
    setTimeout(() => setStatus('Ctrl+S Save  │  Ctrl+X Exit  │  ESC Close'), 2000);

    // Flash the header green briefly
    const hdr = document.getElementById('nano-editor');
    if (hdr) {
      hdr.style.setProperty('--nano-accent', '#00ff88');
      setTimeout(() => hdr.style.setProperty('--nano-accent', '#00f5ff'), 600);
    }
  }

  function close() {
    const editorEl = document.getElementById('nano-editor');
    if (!editorEl) return;
    editorEl.classList.remove('nano-visible');
    setTimeout(() => {
      editorEl.classList.add('nano-hidden');
    }, 350);
    currentFile = null;
  }

  function setStatus(msg) {
    const el = document.getElementById('nano-status');
    if (el) el.textContent = msg;
  }

  function updateLineCount(content) {
    const el = document.getElementById('nano-line-count');
    if (!el) return;
    const lines = content.split('\n').length;
    const chars = content.length;
    el.textContent = `L:${lines}  C:${chars}`;
  }

  function init() {
    if (initialized) return;
    initialized = true;

    const textarea = document.getElementById('nano-textarea');
    const closeBtn = document.getElementById('nano-close');

    if (textarea) {
      textarea.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); }
        if (e.ctrlKey && e.key === 'x') { e.preventDefault(); close(); }
        if (e.key === 'Escape') close();

        // Tab → 2 spaces
        if (e.key === 'Tab') {
          e.preventDefault();
          const s = textarea.selectionStart;
          textarea.value = textarea.value.slice(0, s) + '  ' + textarea.value.slice(s);
          textarea.selectionStart = textarea.selectionEnd = s + 2;
        }
      });

      textarea.addEventListener('input', () => updateLineCount(textarea.value));
    }

    if (closeBtn) closeBtn.addEventListener('click', close);
  }

  return { init, open, close, save };
})();
