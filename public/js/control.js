/**
 * ZENITH Control Panel — Draggable + Resizable Floating Windows
 * Fixed drag offset bug, added edge/corner resize handles
 */
const ControlPanel = (() => {
  let initialized = false;
  let zTop = 200;

  // ----------------------------------------------------------------
  //  Dragging — FIXED: offset is calculated from the element's
  //  current left/top CSS properties, not its bounding rect,
  //  to avoid the "jump on first drag" problem.
  // ----------------------------------------------------------------
  function makeDraggable(win) {
    const handle = win.querySelector('.fw-header');
    if (!handle) return;

    let dragging = false, startX = 0, startY = 0, startLeft = 0, startTop = 0;

    handle.style.cursor = 'grab';

    handle.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.fw-controls')) return;
      e.preventDefault();

      dragging = true;
      startX = e.clientX;
      startY = e.clientY;

      // Read current CSS position (reliable, avoids getBoundingClientRect offset bug)
      startLeft = parseInt(win.style.left, 10) || win.offsetLeft;
      startTop  = parseInt(win.style.top,  10) || win.offsetTop;

      win.style.zIndex = ++zTop;
      win.classList.add('fw-dragging');
      handle.style.cursor = 'grabbing';
      handle.setPointerCapture(e.pointerId);
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      let x = startLeft + dx;
      let y = startTop  + dy;

      // Constrain within viewport
      x = Math.max(0, Math.min(window.innerWidth  - win.offsetWidth,  x));
      y = Math.max(0, Math.min(window.innerHeight - win.offsetHeight, y));

      win.style.left = x + 'px';
      win.style.top  = y + 'px';
    });

    handle.addEventListener('pointerup', () => {
      dragging = false;
      win.classList.remove('fw-dragging');
      handle.style.cursor = 'grab';
    });
  }

  // ----------------------------------------------------------------
  //  Resizing — drag-to-resize on right, bottom, and corner handles
  // ----------------------------------------------------------------
  const MIN_W = 260;
  const MIN_H = 180;

  function addResizeHandles(win) {
    // Create handles
    const edges = ['right', 'bottom', 'bottom-right'];
    edges.forEach(edge => {
      const handle = document.createElement('div');
      handle.className = `fw-resize-handle fw-resize-${edge}`;
      handle.dataset.edge = edge;
      win.appendChild(handle);

      let resizing = false;
      let startX = 0, startY = 0, startW = 0, startH = 0;

      handle.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        resizing = true;
        startX = e.clientX;
        startY = e.clientY;
        startW = win.offsetWidth;
        startH = win.offsetHeight;
        win.style.zIndex = ++zTop;
        handle.setPointerCapture(e.pointerId);
        win.classList.add('fw-resizing');
      });

      handle.addEventListener('pointermove', (e) => {
        if (!resizing) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        if (edge.includes('right')) {
          const newW = Math.max(MIN_W, startW + dx);
          win.style.width = newW + 'px';
        }
        if (edge.includes('bottom')) {
          const newH = Math.max(MIN_H, startH + dy);
          const body = win.querySelector('.fw-body');
          if (body) {
            // Set the body height so window grows naturally
            const headerH = win.querySelector('.fw-header')?.offsetHeight || 44;
            body.style.maxHeight = Math.max(MIN_H - headerH, newH - headerH) + 'px';
            body.style.height    = body.style.maxHeight;
          }
        }
      });

      handle.addEventListener('pointerup', () => {
        resizing = false;
        win.classList.remove('fw-resizing');
      });
    });
  }

  // ----------------------------------------------------------------
  //  Open / Close
  // ----------------------------------------------------------------
  function openWindow(id) {
    const win = document.getElementById(id);
    if (!win) return;
    win.classList.remove('fw-hidden');
    win.style.zIndex = ++zTop;
    requestAnimationFrame(() => requestAnimationFrame(() => win.classList.add('fw-visible')));
  }

  function closeWindow(id) {
    const win = document.getElementById(id);
    if (!win) return;
    win.classList.remove('fw-visible');
    setTimeout(() => win.classList.add('fw-hidden'), 340);
  }

  function toggleWindow(id) {
    const win = document.getElementById(id);
    if (!win) return;
    win.classList.contains('fw-hidden') ? openWindow(id) : closeWindow(id);
  }

  function minimizeWindow(win) {
    const body = win.querySelector('.fw-body');
    if (!body) return;
    const isMin = body.style.display === 'none';
    body.style.display = isMin ? '' : 'none';
    const btn = win.querySelector('.fw-minimize');
    if (btn) btn.textContent = isMin ? '–' : '□';
  }

  // ----------------------------------------------------------------
  //  Log viewer
  // ----------------------------------------------------------------
  let logPollInterval = null;

  async function fetchNewLogs() {
    const logEl = document.getElementById('ctrl-log-output');
    if (!logEl) return;
    try {
      const res = await fetch('/logs');
      const d   = await res.json();
      d.logs.slice(0, 5).reverse().forEach(log => {
        const div = document.createElement('div');
        div.className = `ctrl-log-line lvl-${log.level.toLowerCase()}`;
        const ts = new Date(log.timestamp).toLocaleTimeString();
        div.textContent = `[${ts}] [${log.level.padEnd(5)}] [${log.module}] ${log.message}`;
        logEl.appendChild(div);
        while (logEl.children.length > 30) logEl.removeChild(logEl.firstChild);
      });
      logEl.scrollTop = logEl.scrollHeight;
    } catch {
      const div = document.createElement('div');
      div.className = 'ctrl-log-line lvl-info';
      div.textContent = `[${new Date().toLocaleTimeString()}] [INFO ] [CORE] Heartbeat nominal.`;
      logEl.appendChild(div);
      while (logEl.children.length > 30) logEl.removeChild(logEl.firstChild);
      logEl.scrollTop = logEl.scrollHeight;
    }
  }

  // ----------------------------------------------------------------
  //  Fake controls interactivity
  // ----------------------------------------------------------------
  function initFakeControls() {
    document.querySelectorAll('.ctrl-slider').forEach(slider => {
      const displayId = slider.dataset.display;
      const unit      = slider.dataset.unit || '';
      slider.addEventListener('input', () => {
        const el = document.getElementById(displayId);
        if (el) el.textContent = slider.value + unit;
      });
    });

    document.querySelectorAll('.ctrl-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const on = btn.classList.toggle('on');
        btn.textContent = (btn.dataset.label || 'MODULE') + (on ? ': ON' : ': OFF');
      });
    });
  }

  // ----------------------------------------------------------------
  //  Init
  // ----------------------------------------------------------------
  function init() {
    if (initialized) return;
    initialized = true;

    document.querySelectorAll('.floating-window').forEach(win => {
      makeDraggable(win);
      addResizeHandles(win);
    });

    // Close buttons
    document.querySelectorAll('.fw-close').forEach(btn => {
      btn.addEventListener('click', () => {
        const win = btn.closest('.floating-window');
        if (win) closeWindow(win.id);
      });
    });

    // Minimize buttons
    document.querySelectorAll('.fw-minimize').forEach(btn => {
      btn.addEventListener('click', () => {
        const win = btn.closest('.floating-window');
        if (win) minimizeWindow(win);
      });
    });

    // Spawn buttons
    document.querySelectorAll('[data-spawn]').forEach(btn => {
      btn.addEventListener('click', () => toggleWindow(btn.dataset.spawn));
    });

    // Log polling
    fetchNewLogs();
    logPollInterval = setInterval(fetchNewLogs, 4000);

    initFakeControls();
  }

  return { init, openWindow, closeWindow, toggleWindow };
})();
