/**
 * ZENITH Main Controller v2
 * Boot, cursor, parallax, clock, polling, mode switching, NAV TAB ROUTER
 */

/* =============================================
   BOOT SEQUENCE
   ============================================= */
const bootLines = [
  '[OK]  POST check complete — all hardware nominal',
  '[OK]  ZENITH-OS kernel loaded — v7.4.2-OMEGA',
  '[OK]  Mounting encrypted filesystem — AES-512',
  '[OK]  Initializing NEXUS-CORE AI processes',
  '[OK]  Establishing secure uplink — 00:8F:2A:77:C3:01',
];

async function runBoot() {
  const progressBar = document.getElementById('boot-progress');
  const statusEl    = document.getElementById('boot-status');
  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
  const statuses = ['INITIALIZING...','LOADING KERNEL...','MOUNTING FS...','AI BOOTSTRAP...','UPLINK...','ACCESS GRANTED'];

  for (let i = 0; i < bootLines.length; i++) {
    await delay(i === 0 ? 600 : 380);
    const el = document.getElementById(`bl-${i + 1}`);
    if (el) {
      el.classList.add('active');
      el.textContent = bootLines[i];
      if (i > 0) {
        const prev = document.getElementById(`bl-${i}`);
        if (prev) prev.classList.replace('active', 'done');
      }
    }
    progressBar.style.width = `${((i + 1) / bootLines.length) * 85}%`;
    statusEl.textContent    = statuses[i] || 'LOADING...';
    if (i === 0 && ZenithAudio.playBoot) ZenithAudio.playBoot();
  }

  await delay(300);
  progressBar.style.width = '100%';
  statusEl.textContent    = 'ACCESS GRANTED';
  await delay(600);

  const bootScreen = document.getElementById('boot-screen');
  bootScreen.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
  bootScreen.style.opacity    = '0';
  bootScreen.style.transform  = 'scale(1.05)';
  await delay(800);
  bootScreen.style.display = 'none';

  const app = document.getElementById('app');
  app.classList.remove('hidden');
  app.style.opacity    = '0';
  app.style.transition = 'opacity 1s ease';
  requestAnimationFrame(() => requestAnimationFrame(() => { app.style.opacity = '1'; }));

  initApp();
}

/* =============================================
   NAV TAB ROUTER
   ============================================= */
const ZenithNav = (() => {
  const VIEWS = ['dashboard', 'visualizer', 'control', 'profile'];
  let current  = 'dashboard';
  let inited   = new Set();
  let transitioning = false;

  const onStart  = { visualizer: () => Visualizer.start(), control: () => ControlPanel.init(), profile: () => ProfileView.init() };
  const onStop   = { visualizer: () => Visualizer.stop()  };

  function updateIndicator(tabBtn) {
    const indicator = document.getElementById('tab-indicator');
    const nav       = document.getElementById('tab-nav');
    if (!indicator || !tabBtn || !nav) return;
    const nr  = nav.getBoundingClientRect();
    const br  = tabBtn.getBoundingClientRect();
    indicator.style.left  = (br.left - nr.left) + 'px';
    indicator.style.width = br.width + 'px';
  }

  async function switchView(name) {
    if (name === current || transitioning || !VIEWS.includes(name)) return;
    transitioning = true;

    // Glitch flash
    const app = document.getElementById('app');
    if (app) {
      app.style.filter = 'hue-rotate(180deg) brightness(1.5)';
      setTimeout(() => { app.style.filter = 'hue-rotate(-90deg) brightness(0.8)'; }, 60);
      setTimeout(() => { app.style.filter = ''; }, 120);
    }

    // Stop old view animations
    if (onStop[current]) onStop[current]();

    // Fade out current view
    const oldView = document.getElementById(`view-${current}`);
    if (oldView) {
      oldView.style.opacity   = '0';
      oldView.style.transform = 'translateY(-8px) scale(0.98)';
    }

    await new Promise(r => setTimeout(r, 250));
    if (oldView) oldView.classList.remove('active');

    current = name;

    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
      const active = btn.dataset.view === name;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) updateIndicator(btn);
    });

    // Fade in new view
    const newView = document.getElementById(`view-${name}`);
    if (newView) {
      newView.style.opacity   = '0';
      newView.style.transform = 'translateY(12px) scale(0.98)';
      newView.classList.add('active');
      await new Promise(r => setTimeout(r, 20));
      newView.style.opacity   = '1';
      newView.style.transform = 'translateY(0) scale(1)';
    }

    // Init & start new view
    if (!inited.has(name)) {
      inited.add(name);
      if (onStart[name]) onStart[name]();
    } else {
      if (onStart[name]) onStart[name]();
    }

    transitioning = false;
  }

  function init() {
    inited.add('dashboard');

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        ZenithAudio.playClick && ZenithAudio.playClick();
        switchView(btn.dataset.view);
      });
    });

    // Set initial indicator
    const activeBtn = document.querySelector('.tab-btn.active');
    if (activeBtn) setTimeout(() => updateIndicator(activeBtn), 50);

    // Resize update
    window.addEventListener('resize', () => {
      const ab = document.querySelector('.tab-btn.active');
      if (ab) updateIndicator(ab);
    });
  }

  return { init, switchView };
})();

/* =============================================
   CURSOR
   ============================================= */
function initCursor() {
  const glow = document.getElementById('cursor-glow');
  const dot  = document.getElementById('cursor-dot');
  let mx = 0, my = 0, gx = 0, gy = 0;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.left = `${mx}px`; dot.style.top = `${my}px`;
    if (window.ParticleEngine) ParticleEngine.updateMouse(mx, my);
  });

  function animGlow() {
    gx += (mx - gx) * 0.08;
    gy += (my - gy) * 0.08;
    glow.style.left = `${gx}px`; glow.style.top = `${gy}px`;
    requestAnimationFrame(animGlow);
  }
  animGlow();

  document.addEventListener('mousedown', () => { dot.style.width='20px'; dot.style.height='20px'; dot.style.background='#bf00ff'; });
  document.addEventListener('mouseup',   () => { dot.style.width='10px'; dot.style.height='10px'; dot.style.background='#00f5ff'; });

  document.querySelectorAll('button, .action-btn, .mode-btn, .stat-card, .tab-btn, .spawn-btn').forEach(el => {
    el.addEventListener('mouseenter', () => {
      dot.style.width='22px'; dot.style.height='22px'; dot.style.background='#ff00aa';
      dot.style.boxShadow='0 0 15px rgba(255,0,170,0.6),0 0 40px rgba(255,0,170,0.3)';
    });
    el.addEventListener('mouseleave', () => {
      dot.style.width='10px'; dot.style.height='10px'; dot.style.background='#00f5ff';
      dot.style.boxShadow='0 0 8px #00f5ff,0 0 24px rgba(0,245,255,0.4),0 0 60px rgba(0,245,255,0.15)';
    });
  });
}

/* =============================================
   PARALLAX
   ============================================= */
function initParallax() {
  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });

  function tick() {
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    const dx = (mx - cx) / cx, dy = (my - cy) / cy;
    document.querySelectorAll('.panel, .stat-card, .terminal-window, .vis-panel').forEach((el, i) => {
      const depth = 0.004 + (i % 3) * 0.002;
      el.style.setProperty('--px', `${dx * depth * 40}px`);
      el.style.setProperty('--py', `${dy * depth * 20}px`);
    });
    requestAnimationFrame(tick);
  }
  tick();
}

/* =============================================
   CLOCK
   ============================================= */
function initClock() {
  const el = document.getElementById('header-time');
  function update() {
    const now = new Date();
    const h=String(now.getHours()).padStart(2,'0');
    const m=String(now.getMinutes()).padStart(2,'0');
    const s=String(now.getSeconds()).padStart(2,'0');
    if (el) el.textContent = `${h}:${m}:${s}`;
  }
  update(); setInterval(update, 1000);
}

/* =============================================
   LIVE DATA — /status polling
   ============================================= */
function updateStatusUI(data) {
  const s = data.system;
  const el = id => document.getElementById(id);

  if (el('cpu-val'))    el('cpu-val').textContent    = `${s.cpu.usage}%`;
  if (el('cpu-bar'))    el('cpu-bar').style.width    = `${s.cpu.usage}%`;
  if (el('cpu-temp'))   el('cpu-temp').textContent   = `TEMP: ${s.cpu.temperature}°C | CORES: ${s.cpu.cores}`;
  if (el('ram-val'))    el('ram-val').textContent    = `${s.ram.usage}%`;
  if (el('ram-bar'))    el('ram-bar').style.width    = `${s.ram.usage}%`;
  if (el('ram-detail')) el('ram-detail').textContent = `USED: ${s.ram.used} | FREE: ${s.ram.available}`;
  if (el('proc-val'))   el('proc-val').textContent   = s.processes;
  if (el('threats-val'))el('threats-val').textContent= s.security.intrusions_blocked;
  if (el('dl-val'))     el('dl-val').textContent     = `${s.network.download} MB/s`;
  if (el('ul-val'))     el('ul-val').textContent     = `${s.network.upload} MB/s`;
  if (el('lat-val'))    el('lat-val').textContent    = `${s.network.latency} ms`;
  if (el('pkt-val'))    el('pkt-val').textContent    = s.network.packets;

  if (window.NetGraph)  NetGraph.addPoint(s.network.download / 900);

  if (el('uptime-val')) {
    const u=s.uptime;
    const h=String(Math.floor(u/3600)).padStart(2,'0');
    const m=String(Math.floor((u%3600)/60)).padStart(2,'0');
    const sc=String(Math.floor(u%60)).padStart(2,'0');
    el('uptime-val').textContent = `${h}:${m}:${sc}`;
  }
}

async function pollStatus() {
  try { const res = await fetch('/status'); updateStatusUI(await res.json()); } catch {}
}

/* =============================================
   ACTIVITY FEED — /message polling
   ============================================= */
function addFeedItem(msg, level = 'INFO') {
  const feed = document.getElementById('activity-feed');
  if (!feed) return;
  feed.querySelector('.history-empty')?.remove();

  const item  = document.createElement('div');
  item.className = `feed-item ${level}`;

  const badge = document.createElement('span');
  badge.className   = 'feed-level';
  badge.textContent = level;

  const text = document.createElement('span');
  text.className   = 'feed-msg';
  text.textContent = msg;

  item.appendChild(badge);
  item.appendChild(text);
  feed.insertBefore(item, feed.firstChild);
  while (feed.children.length > 8) feed.removeChild(feed.lastChild);
}

async function pollMessage() {
  try {
    const res = await fetch('/message');
    const d   = await res.json();
    addFeedItem(d.message, d.priority);
    const ticker = document.getElementById('ticker-content');
    const badge  = document.getElementById('ticker-badge');
    if (ticker) { ticker.style.animation='none'; ticker.offsetHeight; ticker.style.animation=''; ticker.textContent=d.message; }
    if (badge) {
      const colors = { LOW:'#00ff88', MEDIUM:'#ffdd00', HIGH:'#ff6600', CRITICAL:'#ff00aa' };
      badge.textContent    = d.priority;
      badge.style.color    = colors[d.priority] || '#00f5ff';
      badge.style.borderColor = colors[d.priority] || 'rgba(0,245,255,.3)';
      badge.style.background  = (colors[d.priority] || '#00f5ff') + '15';
    }
  } catch {
    const msgs = ['ZENITH CORE: All systems nominal.','NEXUS-ENGINE: Neural sync active.','PULSE-MONITOR: Vitals stable.','DARK-PROTOCOL: Keys rotated.'];
    const ticker = document.getElementById('ticker-content');
    if (ticker) ticker.textContent = msgs[Math.floor(Math.random() * msgs.length)];
    addFeedItem(msgs[Math.floor(Math.random() * msgs.length)], ['INFO','DEBUG','WARN'][Math.floor(Math.random()*3)]);
  }
}

/* =============================================
   MODE SWITCHING
   ============================================= */
function initModeButtons() {
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.body.classList.remove('danger-mode', 'ghost-mode');
      const mode = btn.dataset.mode;
      if (mode === 'danger') document.body.classList.add('danger-mode');
      if (mode === 'ghost')  document.body.classList.add('ghost-mode');
      ZenithAudio.playClick();
    });
  });
}

/* =============================================
   DASHBOARD KEYBOARD FOCUS
   ============================================= */
function initDashboardFocus() {
  document.addEventListener('keydown', (e) => {
    // Only capture on dashboard view
    const dashView = document.getElementById('view-dashboard');
    if (!dashView || !dashView.classList.contains('active')) return;

    const input = document.getElementById('terminal-input');
    if (!input) return;

    // Don't steal focus from other inputs/textareas
    const tag = document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement.isContentEditable) return;

    // Ignore modifier-only keys, function keys, special keys
    const ignore = ['Escape','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12',
                    'Tab','CapsLock','Shift','Control','Alt','Meta','ArrowLeft','ArrowRight',
                    'Home','End','PageUp','PageDown','Insert','Delete'];
    if (ignore.includes(e.key) || e.ctrlKey || e.altKey || e.metaKey) return;

    input.focus();
    // Let the character be typed naturally by not calling preventDefault
  });
}

/* =============================================
   OCCASIONAL GLITCH
   ============================================= */
function scheduleRandomGlitch() {
  setInterval(() => {
    if (Math.random() < 0.35) {
      const app = document.getElementById('app');
      if (!app) return;
      app.style.filter = 'hue-rotate(30deg) brightness(1.1)';
      setTimeout(() => { app.style.filter='hue-rotate(-15deg) brightness(0.95)'; setTimeout(()=>{app.style.filter='';},80); }, 60);
    }
  }, 9000);
}

/* =============================================
   INIT ALL
   ============================================= */
function initApp() {
  if (window.ParticleEngine) { ParticleEngine.init(); }
  if (window.NetGraph)       { NetGraph.init(); }
  if (window.BgTexts)        { BgTexts.init(); }

  initCursor();
  initClock();
  initParallax();
  initModeButtons();
  scheduleRandomGlitch();
  initDashboardFocus();

  ZenithNav.init();
  Terminal.init();
  EventSystem.start();

  pollStatus();
  pollMessage();
  setInterval(pollStatus,  4000);
  setInterval(pollMessage, 7000);

  const initMsgs = [
    ['ZENITH CORE online. All modules nominal.',  'INFO'],
    ['Security shield activated. AES-512 active.','INFO'],
    ['Neural AI synchronization: 100%',           'DEBUG'],
  ];
  initMsgs.forEach(([m, l]) => setTimeout(() => addFeedItem(m, l), Math.random() * 2000));
}

/* =============================================
   KICKSTART
   ============================================= */
window.addEventListener('DOMContentLoaded', () => { runBoot(); });
