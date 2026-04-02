/**
 * ZENITH Event Notification System
 * Periodic random system alerts with glow animations
 */
const EventSystem = (() => {
  const pool = [
    { type: 'WARNING',  msg: 'Unauthorized access attempt detected — origin: 192.168.7.42', color: '#ff6600' },
    { type: 'CRITICAL', msg: 'Firewall breach pattern identified. SENTINEL-AI engaging.',    color: '#ff00aa' },
    { type: 'INFO',     msg: 'Encryption keys rotated. AES-512 cipher refreshed.',           color: '#00f5ff' },
    { type: 'SECURE',   msg: 'Biometric token verified. Quantum tunnel authenticated.',       color: '#00ff88' },
    { type: 'WARNING',  msg: 'Memory anomaly in sector 7. Auto-repair sequence initiated.',   color: '#ff6600' },
    { type: 'INFO',     msg: 'Neural sync complete. 14 distributed nodes aligned.',           color: '#00f5ff' },
    { type: 'CRITICAL', msg: 'DDoS vector detected on port 443. Countermeasures active.',    color: '#ff00aa' },
    { type: 'SECURE',   msg: 'Quantum lattice verified. Zero-knowledge proof passed.',        color: '#00ff88' },
    { type: 'WARNING',  msg: 'CPU spike on core-7: 94%. Thermal throttle applied.',           color: '#ff6600' },
    { type: 'INFO',     msg: 'Backup protocol: 3.2TB synced to NEXUS cold storage.',          color: '#00f5ff' },
    { type: 'CRITICAL', msg: 'Root escalation attempt blocked. Session logged.',              color: '#ff00aa' },
    { type: 'SECURE',   msg: 'Intrusion detection model updated. 9,421 new signatures.',      color: '#00ff88' },
  ];

  const icons = { WARNING: '⚠️', CRITICAL: '🚨', INFO: 'ℹ️', SECURE: '🔒' };

  let activeCount = 0;
  const MAX_ACTIVE = 3;

  function show(overrideEvent) {
    if (activeCount >= MAX_ACTIVE) return;
    const ev = overrideEvent || pool[Math.floor(Math.random() * pool.length)];
    const container = document.getElementById('event-container');
    if (!container) return;

    activeCount++;

    const popup = document.createElement('div');
    popup.className = 'event-popup';
    popup.setAttribute('data-type', ev.type.toLowerCase());
    popup.innerHTML = `
      <div class="ep-accent" style="background:${ev.color};box-shadow:0 0 12px ${ev.color}"></div>
      <div class="ep-icon">${icons[ev.type] || '●'}</div>
      <div class="ep-content">
        <div class="ep-type" style="color:${ev.color}">${ev.type}</div>
        <div class="ep-msg">${ev.msg}</div>
        <div class="ep-time">${new Date().toLocaleTimeString()} · ZENITH-CORE</div>
      </div>
      <button class="ep-dismiss" aria-label="Dismiss">✕</button>
    `;

    container.appendChild(popup);
    requestAnimationFrame(() => requestAnimationFrame(() => popup.classList.add('ep-show')));

    const dismiss = () => {
      popup.classList.remove('ep-show');
      popup.classList.add('ep-hide');
      setTimeout(() => { popup.remove(); activeCount = Math.max(0, activeCount - 1); }, 450);
    };

    popup.querySelector('.ep-dismiss').addEventListener('click', dismiss);
    setTimeout(dismiss, 6500);
  }

  function scheduleNext() {
    const delay = 18000 + Math.random() * 42000; // 18–60s
    setTimeout(() => {
      if (Math.random() < 0.8) show();
      scheduleNext();
    }, delay);
  }

  function start() {
    // First event fires after 12 seconds
    setTimeout(() => { show(); scheduleNext(); }, 12000);
  }

  return { start, show };
})();
