/**
 * ZENITH Terminal Engine v2
 * Commands, visual events, file system (localStorage), nano editor
 */
const Terminal = (() => {
  const body     = document.getElementById('terminal-body');
  const input    = document.getElementById('terminal-input');
  const historyEl = document.getElementById('cmd-history');

  let commandHistory = [];
  let historyIndex   = -1;
  let busy           = false;
  let overdriveActive = false;
  let abortExecution  = false;
  let activePromptResolve = null;

  // ---- HELPERS ----
  function delay(ms) {
    return new Promise((resolve, reject) => {
      let t = 0;
      const effective = overdriveActive ? Math.max(ms * 0.2, 10) : ms;
      const interval = 20;
      const timer = setInterval(() => {
        if (abortExecution) { clearInterval(timer); reject(new Error('ABORTED')); return; }
        t += interval;
        if (t >= effective) { clearInterval(timer); resolve(); }
      }, interval);
    });
  }

  function formatUptime(s) {
    const h  = Math.floor(s / 3600);
    const m  = Math.floor((s % 3600) / 60);
    const sc = Math.floor(s % 60);
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sc).padStart(2,'0')}`;
  }

  function print(text, cls = 'out', charDelay = 6) {
    return new Promise((resolve, reject) => {
      if (cls === 'blank') {
        const line = document.createElement('div');
        line.className = 't-line blank';
        body.appendChild(line);
        scrollBot();
        return resolve();
      }

      const effectiveDelay = overdriveActive ? Math.max(Math.floor(charDelay * 0.15), 1) : charDelay;

      const line   = document.createElement('div');
      line.className = `t-line ${cls}`;
      const span   = document.createElement('span');
      const cursor = document.createElement('span');
      cursor.className = 'typing-cursor';
      line.appendChild(span);
      line.appendChild(cursor);
      body.appendChild(line);
      scrollBot();

      let i = 0;
      const type = () => {
        if (abortExecution) { cursor.remove(); return reject(new Error('ABORTED')); }
        if (i <= text.length) {
          span.textContent = text.slice(0, i++);
          scrollBot();
          setTimeout(type, effectiveDelay);
        } else {
          cursor.remove();
          resolve();
        }
      };
      type();
    });
  }

  async function printLines(lines) {
    for (const l of lines) {
      await print(l.text, l.cls || 'out', l.delay || 4);
    }
  }

  function showProgress(label, totalMs) {
    const effective = overdriveActive ? Math.max(totalMs * 0.15, 80) : totalMs;
    return new Promise((resolve, reject) => {
      const wrap  = document.createElement('div');
      wrap.className = 't-progress-wrap';

      const labelEl = document.createElement('span');
      labelEl.style.cssText = 'font-size:.72rem;color:rgba(180,220,255,0.6);min-width:220px;';
      labelEl.textContent = label + '...';

      const track = document.createElement('div');
      track.className = 't-progress-track';
      const fill  = document.createElement('div');
      fill.className = 't-progress-fill';
      const pct   = document.createElement('span');
      pct.className = 't-progress-label';
      pct.textContent = '0%';

      track.appendChild(fill);
      wrap.appendChild(labelEl);
      wrap.appendChild(track);
      wrap.appendChild(pct);
      body.appendChild(wrap);
      scrollBot();

      let progress = 0;
      const steps    = 20;
      const stepTime = effective / steps;
      const interval = setInterval(() => {
        if (abortExecution) { clearInterval(interval); reject(new Error('ABORTED')); return; }
        progress += 100 / steps;
        if (progress >= 100) {
          progress = 100;
          clearInterval(interval);
          setTimeout(resolve, 80);
        }
        fill.style.width    = `${progress}%`;
        pct.textContent     = `${Math.round(progress)}%`;
        scrollBot();
      }, stepTime);
    });
  }

  function scrollBot() { body.scrollTop = body.scrollHeight; }

  function escapeHtml(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function trackCmd() {
    const key = window.Auth ? Auth.getUserKey('zenith_cmd_count') : 'zenith_cmd_count';
    const count = parseInt(localStorage.getItem(key) || '0') + 1;
    localStorage.setItem(key, count.toString());
  }

  function updatePrompt() {
    const user = window.Auth && Auth.getCurrentUser() ? Auth.getCurrentUser() : 'root';
    const prefix = document.querySelector('.prompt-prefix');
    if (prefix) prefix.innerHTML = `${escapeHtml(user)}<span class="at">@</span>zenith<span class="tilde">~</span>`;
  }

  function promptInput(text, isPassword = false) {
    return new Promise(resolve => {
      const line = document.createElement('div');
      line.className = 't-line cmd prompt-line';
      line.innerHTML = `<span class="t-prompt" style="color:#ffdd00">${escapeHtml(text)}</span>`;
      body.appendChild(line);
      scrollBot();

      busy = false;
      input.disabled = false;
      if (isPassword) input.type = 'password';
      input.focus();

      activePromptResolve = (val) => {
        input.type = 'text';
        busy = true;
        line.innerHTML += `<span style="color:#00f5ff;margin-left:8px">${isPassword ? '*'.repeat(val.length) : escapeHtml(val)}</span>`;
        resolve(val);
      };
    });
  }

  // ---- VISUAL EVENTS ----
  function triggerGlitch() {
    const overlay = document.getElementById('glitch-overlay');
    const app     = document.getElementById('app');
    if (overlay) {
      overlay.classList.remove('hidden');
      setTimeout(() => overlay.classList.add('hidden'), 2800);
    }
    if (app) {
      let frames = 0;
      const flicker = setInterval(() => {
        app.style.filter = frames % 2 === 0
          ? 'hue-rotate(120deg) brightness(1.4) contrast(1.2)'
          : 'hue-rotate(-60deg) brightness(0.7) saturate(2)';
        frames++;
        if (frames > 10) { clearInterval(flicker); app.style.filter = ''; }
      }, 80);
    }
  }

  function triggerHackOverlay() {
    const overlay = document.getElementById('hack-overlay');
    const app     = document.getElementById('app');
    if (overlay) {
      overlay.classList.remove('hidden');
      setTimeout(() => overlay.classList.add('hidden'), 3200);
    }
    if (app) {
      let frames = 0;
      const flash = setInterval(() => {
        app.style.background = frames % 2 === 0 ? 'rgba(255,0,0,0.04)' : '';
        frames++;
        if (frames > 8) { clearInterval(flash); app.style.background = ''; }
      }, 200);
    }
  }

  function triggerOverdrive() {
    overdriveActive = true;
    const app = document.getElementById('app');
    if (app) app.classList.add('overdrive-mode');

    // Show play overlay
    const overlay = document.getElementById('play-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      if (window.PlayAnimation) PlayAnimation.start();
    }

    setTimeout(() => {
      overdriveActive = false;
      if (app) app.classList.remove('overdrive-mode');
      if (overlay) {
        if (window.PlayAnimation) PlayAnimation.stop();
        overlay.classList.add('hidden');
      }
    }, 8000);
  }

  function triggerAnimWipe() {
    return new Promise(resolve => {
      const wipe = document.createElement('div');
      wipe.className = 'terminal-wipe';
      body.appendChild(wipe);
      wipe.style.width = '0%';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        wipe.style.width = '100%';
        setTimeout(() => {
          body.innerHTML = '';
          resolve();
        }, 400);
      }));
    });
  }

  // ---- COMMANDS ----
  const commands = {
    help: async () => {
      await printLines([
        { text: '╔══════════════════════════════════════════════════╗', cls: 'sys' },
        { text: '║         ZENITH COMMAND REFERENCE v2.0            ║', cls: 'sys' },
        { text: '╚══════════════════════════════════════════════════╝', cls: 'sys' },
        { text: '', cls: 'blank' },
        { text: '  ── SYSTEM ─────────────────────────────────────', cls: 'sys' },
        { text: '  login       — authenticate operator',             cls: 'out' },
        { text: '  signup      — register new operator',             cls: 'out' },
        { text: '  logout      — terminate session',                 cls: 'out' },
        { text: '  help        — show this command list',            cls: 'out' },
        { text: '  status      — fetch live system status',          cls: 'out' },
        { text: '  scan        — run deep-scan of modules',          cls: 'out' },
        { text: '  ping        — ping internal network nodes',       cls: 'out' },
        { text: '  logs        — display recent activity logs',      cls: 'out' },
        { text: '  msg         — fetch random system message',       cls: 'out' },
        { text: '  whoami      — identify current operator',         cls: 'out' },
        { text: '  time        — show current system timestamp',     cls: 'out' },
        { text: '  reboot      — soft-reboot the terminal session',  cls: 'out' },
        { text: '  sound       — toggle audio feedback',             cls: 'out' },
        { text: '', cls: 'blank' },
        { text: '  ── FILE SYSTEM ────────────────────────────────', cls: 'sys' },
        { text: '  ls          — list all stored files',             cls: 'out' },
        { text: '  touch <f>   — create an empty file',             cls: 'out' },
        { text: '  nano <f>    — open editor for a file',           cls: 'out' },
        { text: '  cat <f>     — display file content',             cls: 'out' },
        { text: '  rm <f>      — delete a file',                    cls: 'out' },
        { text: '', cls: 'blank' },
        { text: '  ── VISUAL EVENTS ──────────────────────────────', cls: 'sys' },
        { text: '  glitch      — screen distortion + flicker',      cls: 'out' },
        { text: '  hack        — red warning flash + breach sim',   cls: 'out' },
        { text: '  overdrive   — max animation speed for 8s',       cls: 'out' },
        { text: '  clear / cls — animated screen wipe',             cls: 'out' },
        { text: '', cls: 'blank' },
        { text: '  ★ Tip: try hack, glitch, overdrive, matrix', cls: 'info' },
      ]);
    },

    login: async () => {
      if (window.Auth && Auth.getCurrentUser()) {
        await print(`You are already logged in as ${Auth.getCurrentUser()}.`);
        return;
      }
      const username = await promptInput('Username: ');
      if (abortExecution) return;
      const password = await promptInput('Password: ', true);
      if (abortExecution) return;
      let res = {success: false, message: 'Auth missing'};
      if (window.Auth) {
        const authRes = Auth.login(username, password);
        res = authRes && authRes.then ? await authRes : authRes;
      }
      
      if (res && res.success) {
        updatePrompt();
        await print(`✓ ${res.message}`, 'info');
      } else {
        await print(`ERROR: ${res ? res.message : 'Unknown'}`, 'err');
      }
    },

    signup: async () => {
      if (window.Auth && Auth.getCurrentUser()) {
        await print(`You are currently logged in. Run 'logout' first.`);
        return;
      }
      const username = await promptInput('New Username: ');
      if (abortExecution) return;
      const password = await promptInput('New Password: ', true);
      if (abortExecution) return;
      let res = {success: false, message: 'Auth missing'};
      if (window.Auth) {
        const authRes = Auth.signUp(username, password);
        res = authRes && authRes.then ? await authRes : authRes;
      }

      if (res && res.success) {
        updatePrompt();
        await print(`✓ ${res.message}`, 'info');
      } else {
        await print(`ERROR: ${res ? res.message : 'Unknown'}`, 'err');
      }
    },

    logout: async () => {
      if (window.Auth) Auth.logout();
      updatePrompt();
      await print('✓ Session terminated. You are now a guest.', 'info');
    },

    status: async () => {
      await print('Connecting to ZENITH-CORE API...', 'sys');
      await showProgress('Fetching system telemetry', 1200);
      try {
        const res  = await fetch('/status');
        const data = await res.json();
        const s    = data.system;
        await printLines([
          { text: `  STATUS        : ${data.status}`,                                     cls: 'info' },
          { text: `  TIMESTAMP     : ${data.timestamp}`,                                  cls: 'out'  },
          { text: `  OS VERSION    : ${s.version}`,                                       cls: 'out'  },
          { text: `  CPU MODEL     : ${s.cpu.model}`,                                     cls: 'out'  },
          { text: `  CPU USAGE     : ${s.cpu.usage}%`,  cls: s.cpu.usage > 70 ? 'warn' : 'info' },
          { text: `  CPU TEMP      : ${s.cpu.temperature}°C`,                             cls: 'out'  },
          { text: `  RAM USAGE     : ${s.ram.usage}% (${s.ram.used} / ${s.ram.total})`,  cls: 'out'  },
          { text: `  DOWNLOAD      : ${s.network.download} MB/s`,                         cls: 'info' },
          { text: `  LATENCY       : ${s.network.latency}ms`,                             cls: 'out'  },
          { text: `  PROCESSES     : ${s.processes}`,                                     cls: 'out'  },
          { text: `  FIREWALL      : ${s.security.firewall}`,                             cls: 'info' },
          { text: `  THREATS BLOCK : ${s.security.intrusions_blocked}`,                   cls: 'warn' },
          { text: `  ENCRYPTION    : ${s.security.encryption}`,                           cls: 'info' },
          { text: `  UPTIME        : ${formatUptime(s.uptime)}`,                          cls: 'out'  },
        ]);
        ZenithAudio.playSuccess();
      } catch (e) {
        await print('ERROR: Could not connect to ZENITH-CORE!', 'err');
        ZenithAudio.playError();
      }
    },

    scan: async () => {
      const modules = [
        'MEMORY-FORGE   ', 'NEXUS-ENGINE   ', 'FIREWALL-DELTA ',
        'QUANTUM-ROUTER ', 'SENTINEL-AI    ', 'PULSE-MONITOR  ',
        'CRYPTO-LAYER   ', 'TIME-CORE      ', 'GRID-SIGNAL    ',
      ];
      await print('Initiating full system deep-scan...', 'sys');
      await delay(300);
      for (const mod of modules) {
        const ok = Math.random() > 0.15;
        await showProgress(`Scanning ${mod}`, Math.random() * 400 + 300);
        await print(`  ${mod} → ${ok ? '✓ NOMINAL' : '⚠ WARNING'}`, ok ? 'info' : 'warn');
      }
      await print('', 'blank');
      await print('Deep-scan complete. Running auto-repair...', 'sys');
      await showProgress('Auto-repair', 900);
      await print('✓ All modules operational. Health: 98.7%', 'info');
      ZenithAudio.playSuccess();
    },

    ping: async () => {
      const nodes = ['NEXUS-NODE-01','NEXUS-NODE-02','SENTINEL-HUB','UPLINK-SAT-7','DARK-RELAY-4'];
      await print('Pinging internal network mesh...', 'sys');
      for (const node of nodes) {
        await delay(Math.random() * 250 + 150);
        const ms = Math.floor(Math.random() * 12 + 2);
        await print(`  ${node.padEnd(20)} — ${ms}ms TTL=64 ✓`, 'info');
      }
      await print('Network mesh: 5/5 nodes online.', 'out');
    },

    whoami: async () => {
      await printLines([
        { text: '  USER      : root',                             cls: 'info' },
        { text: '  HOST      : zenith-omega-node',                cls: 'out'  },
        { text: '  CLEARANCE : ALPHA-7 (UNRESTRICTED)',           cls: 'warn' },
        { text: '  SESSION   : ENCRYPTED / ANONYMOUS',            cls: 'info' },
        { text: '  LOCATION  : [CLASSIFIED] — SECTOR 7G',         cls: 'sys'  },
      ]);
    },

    time: async () => {
      await print(`ZENITH-TIME: ${new Date().toUTCString()}`, 'info');
      await print(`LOCAL TIME : ${new Date().toLocaleString()}`,  'out');
      await print(`EPOCH      : ${Date.now()}ms`,                 'out');
    },

    msg: async () => {
      await print('Requesting system message from NEXUS...', 'sys');
      await delay(500);
      try {
        const res = await fetch('/message');
        const d   = await res.json();
        await print('', 'blank');
        await print(`[${d.id}] [${d.priority}]`, d.priority === 'CRITICAL' ? 'err' : d.priority === 'HIGH' ? 'warn' : 'info');
        await print(`  ${d.message}`,            'out');
        await print(`  Source: ${d.source} | ${d.timestamp}`, 'sys');
      } catch {
        await print('ERROR: Could not reach message service.', 'err');
      }
    },

    logs: async () => {
      await print('Fetching recent activity logs...', 'sys');
      await showProgress('Loading log buffer', 800);
      try {
        const res = await fetch('/logs');
        const d   = await res.json();
        await print('', 'blank');
        for (const log of d.logs) {
          const lvlColor = { INFO:'info', WARN:'warn', ERROR:'err', DEBUG:'sys' }[log.level] || 'out';
          await print(`  [${log.level.padEnd(5)}] [${log.module}] ${log.message}`, lvlColor, 10);
        }
      } catch {
        await print('ERROR: Log service unavailable.', 'err');
      }
    },

    // ---- FILE SYSTEM COMMANDS ----
    ls: async () => {
      const files = FS.ls();
      if (files.length === 0) {
        await print('  (empty — no files found)', 'sys');
        await print('  Use "touch <name>" to create a file.', 'out');
        return;
      }
      await print(`  ${files.length} file(s) in zenith://storage/`, 'sys');
      await print('', 'blank');
      for (const f of files) {
        const content = FS.cat(f);
        const size    = new Blob([content]).size;
        await print(`  📄  ${f.padEnd(24)} ${size} bytes`, 'info', 3);
      }
    },

    touch: async (args) => {
      const filename = args[0];
      if (!filename) { await print('Usage: touch <filename>', 'err'); return; }
      if (FS.exists(filename)) {
        await print(`  File already exists: ${filename}`, 'warn');
        return;
      }
      FS.touch(filename);
      await print(`  ✓ Created: ${filename}`, 'info');
    },

    cat: async (args) => {
      const filename = args[0];
      if (!filename) { await print('Usage: cat <filename>', 'err'); return; }
      if (!FS.exists(filename)) {
        await print(`  cat: ${filename}: No such file`, 'err');
        return;
      }
      const content = FS.cat(filename);
      if (!content) {
        await print(`  (empty file)`, 'sys');
        return;
      }
      const lines = content.split('\n');
      for (const line of lines) {
        await print(`  ${line}`, 'out', 3);
      }
    },

    nano: async (args) => {
      const filename = args[0];
      if (!filename) { await print('Usage: nano <filename>', 'err'); return; }
      await print(`  Opening ${filename} in nano editor...`, 'sys');
      await delay(200);
      NanoEditor.open(filename);
    },

    rm: async (args) => {
      const filename = args[0];
      if (!filename) { await print('Usage: rm <filename>', 'err'); return; }
      if (!FS.exists(filename)) {
        await print(`  rm: ${filename}: No such file`, 'err');
        return;
      }
      const ok = FS.rm(filename);
      if (ok) {
        await print(`  ✓ Deleted: ${filename}`, 'warn');
      } else {
        await print(`  ERROR: Could not delete ${filename}`, 'err');
      }
    },

    // ---- VISUAL EVENT COMMANDS ----
    glitch: async () => {
      ZenithAudio.playGlitch();
      await print('⚠ SYSTEM DESTABILIZATION DETECTED', 'err');
      triggerGlitch();
      await delay(300);
      await print('Distortion field activated. Frequencies unstable.', 'warn');
    },

    hack: async () => {
      ZenithAudio.playAlert();
      await print('⚠ WARNING: Initiating simulated breach protocol...', 'err');
      triggerHackOverlay();
      await delay(400);
      const lines = [
        'Bypassing firewall layer 1...',
        'Injecting rootkit payload...',
        'Escalating privileges...',
        'Decrypting vault sector 7...',
        'Cloning authentication tokens...',
        'Installing backdoor on port 4444...',
        'Erasing access logs...',
      ];
      for (const line of lines) {
        await showProgress(line, Math.random() * 500 + 300);
        await print(`  ✓ ${line}`, 'warn', 20);
      }
      await delay(300);
      await print('', 'blank');
      await print('★ SIMULATION COMPLETE — All actions were FICTIONAL ★', 'info');
      await print('  No actual system was harmed. Visual demo only.', 'out');
      ZenithAudio.playSuccess();
    },

    matrix: async () => {
      await print('MATRIX view has been removed. Use the VISUALIZER tab instead.', 'warn');
    },

    overdrive: async () => {
      await print('ZENITH OVERDRIVE ENGAGED ⚡', 'info');
      await print('Launching visual overdrive sequence...', 'sys');
      ZenithAudio.playSuccess();
      triggerOverdrive();
    },

    play: async () => {
      await commands.overdrive();
    },

    reboot: async () => {
      await print('Initiating soft-reboot sequence...', 'warn');
      await showProgress('Saving session state', 600);
      await showProgress('Flushing memory buffers', 400);
      await showProgress('Reinitializing modules', 500);
      await delay(200);
      body.innerHTML = '';
      await print('✓ Terminal rebooted. Session restored.', 'info');
      await print('Type "help" to see available commands.', 'out');
      ZenithAudio.playBoot();
    },

    sound: async () => {
      const state = ZenithAudio.toggle();
      await print(`Audio feedback: ${state ? '✓ ENABLED' : '✗ DISABLED'}`, 'info');
    },

    clear: async () => { await triggerAnimWipe(); },
    cls:   async () => { await triggerAnimWipe(); },
  };

  // ---- COMMAND HANDLER ----
  async function run(rawCmd) {
    if (busy) return;
    const parts = rawCmd.trim().split(/\s+/);
    const cmd   = parts[0].toLowerCase();
    const args  = parts.slice(1);
    if (!cmd) return;

    abortExecution = false;
    busy = true;
    input.disabled = true;

    const cmdLine = document.createElement('div');
    cmdLine.className = 't-line cmd';
    cmdLine.innerHTML = `<span class="t-prompt">root@zenith~</span><span style="color:#bf00ff;margin:0 6px">❯</span><span>${escapeHtml(rawCmd)}</span>`;
    body.appendChild(cmdLine);
    scrollBot();

    ZenithAudio.playBeep();
    commandHistory = [rawCmd, ...commandHistory.slice(0, 19)];
    historyIndex   = -1;
    updateHistory();
    trackCmd();

    try {
      await delay(80);
      if (commands[cmd]) {
        await commands[cmd](args);
      } else {
        if (window.ZenithAudio && ZenithAudio.playError) ZenithAudio.playError();
        await print(`Command not found: '${cmd}'. Type 'help' for available commands.`, 'err');
      }
    } catch (e) {
      if (e.message === 'ABORTED') {
        const errLine = document.createElement('div');
        errLine.className = 't-line err';
        errLine.textContent = '^C Execution terminated.';
        body.appendChild(errLine);
        scrollBot();
      } else {
        console.error(e);
        await print(`Internal error: ${e.message}`, 'err');
      }
    }

    await print('', 'blank');
    busy = false;
    input.disabled = false;
    input.focus();
    scrollBot();
  }

  function updateHistory() {
    if (!historyEl) return;
    historyEl.innerHTML = '';
    if (commandHistory.length === 0) {
      historyEl.innerHTML = '<div class="history-empty">No commands yet</div>';
      return;
    }
    commandHistory.slice(0, 8).forEach((c, idx) => {
      const item = document.createElement('div');
      item.className = 'history-item';
      item.textContent = c;

      // Click: fill input + scroll terminal to that command + highlight it
      item.addEventListener('click', () => {
        // Fill input
        input.value = c;
        input.focus();

        // Find the matching .t-line.cmd in terminal body and scroll+highlight
        const cmdLines = body.querySelectorAll('.t-line.cmd');
        // Map history index → executed line (commandHistory[0] is most recent,
        // body lines are in chronological order so search from end)
        const targetLine = (() => {
          let matchCount = 0;
          const allCmds = Array.from(cmdLines).reverse();
          for (const line of allCmds) {
            if (line.textContent.includes(c)) {
              if (matchCount === idx) return line;
              matchCount++;
            }
          }
          return allCmds[0] || null;
        })();

        if (targetLine) {
          // Smooth scroll to command
          targetLine.scrollIntoView({ behavior: 'smooth', block: 'center' });

          // Glow highlight for 1.4s
          targetLine.classList.add('cmd-highlight');
          setTimeout(() => targetLine.classList.remove('cmd-highlight'), 1400);
        }
      });

      historyEl.appendChild(item);
    });
  }

  async function welcome() {
    await printLines([
      { text: '╔═══════════════════════════════════════════════════╗', cls: 'sys' },
      { text: '║      ZENITH TERMINAL PLAYGROUND  v7.4.2-OMEGA     ║', cls: 'sys' },
      { text: '║              NEXUS-CORE AI  ONLINE                ║', cls: 'sys' },
      { text: '╚═══════════════════════════════════════════════════╝', cls: 'sys' },
      { text: '', cls: 'blank' },
      { text: '  Welcome, operator. All systems are nominal.',       cls: 'info' },
      { text: '  File system: localStorage (persistent)',            cls: 'out'  },
      { text: '  Type "help" to see all available commands.',        cls: 'out'  },
      { text: '  Quick: status · scan · hack · overdrive', cls: 'out'  },
      { text: '', cls: 'blank' },
    ]);
  }

  function init() {
    if (!input) return;

    NanoEditor.init();

    input.addEventListener('keydown', async (e) => {
      if (e.key === 'Enter') {
        const val = input.value;
        input.value = '';
        if (activePromptResolve) {
          const res = activePromptResolve;
          activePromptResolve = null;
          res(val);
          return;
        }
        await run(val);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (historyIndex < commandHistory.length - 1) {
          historyIndex++;
          input.value = commandHistory[historyIndex] || '';
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyIndex > 0) {
          historyIndex--;
          input.value = commandHistory[historyIndex] || '';
        } else {
          historyIndex = -1;
          input.value = '';
        }
      } else {
        ZenithAudio.playKeyClick();
      }
    });

    // (Matrix overlay removed)

    // Quick action buttons
    document.querySelectorAll('.action-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const cmd = btn.dataset.cmd;
        if (!cmd) return;
        if (window.ZenithAudio && ZenithAudio.playClick) ZenithAudio.playClick();
        run(cmd);
      });
    });

    document.getElementById('terminal-window')?.addEventListener('click', () => input.focus());

    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.key.toLowerCase() === 'c') {
         if (busy || activePromptResolve) {
            abortExecution = true;
            if (activePromptResolve) {
               activePromptResolve(''); 
               activePromptResolve = null;
               input.type = 'text';
               input.value = '';
            }
         }
      }
    });

    welcome();
  }

  return { init, run };
})();
