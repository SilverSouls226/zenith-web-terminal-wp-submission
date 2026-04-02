/**
 * ZENITH Profile View
 * Fake operator profile with achievements, skill bars, and live stats
 */
const ProfileView = (() => {
  let initialized = false;

  const achievements = [
    { icon: '🔐', name: 'First Login',      desc: 'Accessed Zenith for the first time',   unlocked: true  },
    { icon: '💻', name: 'Terminal Master',  desc: 'Ran 50+ terminal commands',             unlocked: true  },
    { icon: '🌐', name: 'Network Ghost',    desc: 'Successfully pinged all 5 nodes',       unlocked: true  },
    { icon: '⚡', name: 'Overdrive',        desc: 'Triggered the overdrive animation',     unlocked: true  },
    { icon: '🛡️', name: 'Iron Shield',      desc: 'Repelled 100 intrusion attempts',       unlocked: true  },
    { icon: '🔥', name: 'Hack Simulator',   desc: 'Executed the full hack sequence',       unlocked: false },
    { icon: '🌌', name: 'Matrix Diver',     desc: 'Spent 60s inside the Matrix view',     unlocked: false },
    { icon: '🗃️', name: 'File Wrangler',    desc: 'Created 10+ files in the file system', unlocked: false },
    { icon: '👁️', name: 'All-Seeing',       desc: 'Visited every single view',             unlocked: false },
    { icon: '🌌', name: 'Deep Space Op',    desc: 'Reach operator rank Level 10',          unlocked: false },
    { icon: '🎯', name: 'Precision Strike', desc: 'Execute 5 commands within 10 seconds', unlocked: false },
    { icon: '🧬', name: 'DNA Cipher',       desc: 'Decrypt the hidden system message',    unlocked: false },
  ];

  function getStats() {
    const sessionKey = window.Auth ? Auth.getUserKey('zenith_session_start') : 'zenith_session_start';
    const cmdKey = window.Auth ? Auth.getUserKey('zenith_cmd_count') : 'zenith_cmd_count';
    const intrKey = window.Auth ? Auth.getUserKey('zenith_intrusions') : 'zenith_intrusions';
    
    const sessionStart = parseInt(localStorage.getItem(sessionKey) || Date.now());
    const uptime = Math.max(0, Math.floor((Date.now() - sessionStart) / 1000));
    const commands = parseInt(localStorage.getItem(cmdKey) || '0');
    const files = window.FS ? FS.ls().length : 0;
    const intrusions = parseInt(localStorage.getItem(intrKey) || '247');
    return { uptime, commands, files, intrusions };
  }

  function animateBar(el, targetPct) {
    if (!el) return;
    el.style.width = '0%';
    let cur = 0;
    const step = () => {
      cur = Math.min(cur + 1.2, targetPct);
      el.style.width = cur + '%';
      if (cur < targetPct) requestAnimationFrame(step);
    };
    setTimeout(() => requestAnimationFrame(step), 200);
  }

  function renderAchievements() {
    const grid = document.getElementById('achievement-grid');
    if (!grid) return;
    grid.innerHTML = '';
    achievements.forEach(a => {
      const card = document.createElement('div');
      card.className = `ach-card ${a.unlocked ? 'ach-unlocked' : 'ach-locked'}`;
      card.title = a.desc;
      card.innerHTML = `
        <div class="ach-icon-wrap">${a.icon}</div>
        <div class="ach-name">${a.name}</div>
        <div class="ach-desc">${a.desc}</div>
        ${a.unlocked ? '<div class="ach-badge">✓ UNLOCKED</div>' : '<div class="ach-badge ach-badge-locked">LOCKED</div>'}
      `;
      grid.appendChild(card);
    });
  }

  function updateStats() {
    const s = getStats();
    const el = id => document.getElementById(id);

    if (el('prof-stat-cmds'))  el('prof-stat-cmds').textContent  = s.commands;
    if (el('prof-stat-files')) el('prof-stat-files').textContent = s.files;
    if (el('prof-stat-intr'))  el('prof-stat-intr').textContent  = s.intrusions;

    if (el('prof-stat-uptime')) {
      const h = Math.floor(s.uptime / 3600);
      const m = Math.floor((s.uptime % 3600) / 60);
      const sc = s.uptime % 60;
      el('prof-stat-uptime').textContent =
        String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0') + ':' + String(sc).padStart(2,'0');
    }
  }

  // Rotating avatar ring
  function animateAvatar() {
    const ring = document.getElementById('avatar-ring');
    if (!ring) return;
    let angle = 0;
    const spin = () => {
      angle += 0.4;
      ring.style.transform = `rotate(${angle}deg)`;
      requestAnimationFrame(spin);
    };
    spin();
  }

  function refresh() {
    const sessionKey = window.Auth ? Auth.getUserKey('zenith_session_start') : 'zenith_session_start';
    const intrKey = window.Auth ? Auth.getUserKey('zenith_intrusions') : 'zenith_intrusions';

    if (!localStorage.getItem(sessionKey)) {
      localStorage.setItem(sessionKey, Date.now().toString());
    }
    if (!localStorage.getItem(intrKey)) {
      localStorage.setItem(intrKey, (200 + Math.floor(Math.random() * 200)).toString());
    }

    const usernameEl = document.querySelector('.profile-username');
    if (usernameEl) {
      usernameEl.textContent = (window.Auth && Auth.getCurrentUser()) ? Auth.getCurrentUser() : 'GUEST_OPERATOR';
    }

    renderAchievements();
    updateStats();
  }

  function init() {
    if (initialized) return;
    initialized = true;

    refresh();
    setInterval(updateStats, 2000);
    animateAvatar();

    // Skill bars
    animateBar(document.getElementById('skill-bar-1'), 88);
    animateBar(document.getElementById('skill-bar-2'), 74);
    animateBar(document.getElementById('skill-bar-3'), 95);
    animateBar(document.getElementById('skill-bar-4'), 61);
    animateBar(document.getElementById('skill-bar-xp'), 72);
  }

  return { init, refresh };
})();
