/**
 * ZENITH Data Visualizer — v3.0
 * Animated line graph, radial arc chart, and interactive node topology
 * - Slowed stat updates with smooth interpolation
 * - Draggable nodes with autonomous movement
 * - Crisp, high-contrast node labels
 */
const Visualizer = (() => {
  let initialized = false;
  let animRunning = false;
  let animFrame = null;

  // Rolling data history
  const MAX_PTS = 250;
  const history = { cpu: [], ram: [], net: [], sec: [] };

  // Canvas refs
  let lineCanvas, lineCtx;
  let radCanvas, radCtx;
  let nodeCanvas, nodeCtx;

  // Node graph state
  let nodes = [];
  let radAngle = 0;
  let tickCount = 0;

  // Smooth displayed stat values (lerp targets)
  const displayed = { cpu: 50, ram: 55, net: 40, sec: 85 };
  // Actual targets updated slowly
  const targets   = { cpu: 30, ram: 45, net: 15, sec: 95 };

  // Realistic variation state
  const state = {
    cpu: { base: 25, spike: false },
    ram: { base: 45 },
    net: { base: 10, active: false },
    sec: { base: 95 }
  };

  // Node drag state
  let dragNode = null;
  let dragOffX = 0, dragOffY = 0;

  // ----------------------------------------------------------------
  //  Data generation — realistic system behavior
  // ----------------------------------------------------------------
  function genTargets() {
    // Large architectural shifts (e.g. every 180 frames)
    if (tickCount % 180 === 0) {
      // CPU: mostly idle, occasional high spikes
      if (Math.random() < 0.25) state.cpu.spike = !state.cpu.spike;
      targets.cpu = state.cpu.spike
        ? state.cpu.base + 50 + Math.random() * 20 // Spike (75-95)
        : state.cpu.base + Math.random() * 15;     // Idle (25-40)

      // RAM: unstable shifts, frequently dumps or spikes
      if (Math.random() < 0.3) state.ram.base += (Math.random() - 0.5) * 30;
      state.ram.base = Math.max(20, Math.min(90, state.ram.base));
      targets.ram = state.ram.base + (Math.random() - 0.5) * 10;

      // Net: mostly quiet wait states, bursty traffic
      if (Math.random() < 0.2) state.net.active = !state.net.active;
      targets.net = state.net.active
        ? 150 + Math.random() * 150 // Burst (150-300)
        : 50 + Math.random() * 40;  // Quiet (50-90)

      // Sec: high steady state, rarely spots anomaly
      if (Math.random() < 0.08) targets.sec = 70 + Math.random() * 15; // Alert
      else targets.sec = state.sec.base + Math.random() * 5;           // Normal

    } else if (tickCount % 40 === 0 && Math.random() < 0.3) {
      // Occasional quick telemetry variance spikes
      targets.cpu += (Math.random() > 0.5 ? 1 : -1) * (15 + Math.random() * 20);
      targets.ram += (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 20);
      targets.net += (Math.random() > 0.5 ? 1 : -1) * (40 + Math.random() * 60);

    } else {
      // Gentle frame-to-frame noise to keep lines "alive" but not chaotic
      targets.cpu += (Math.random() - 0.5) * 0.3;
      targets.ram += (Math.random() - 0.5) * 0.6;
      targets.net += (Math.random() - 0.5) * 1.5;
      targets.sec += (Math.random() - 0.5) * 0.1;
    }

    targets.cpu = Math.max(15, Math.min(100, targets.cpu));
    targets.ram = Math.max(30, Math.min(100, targets.ram));
    targets.net = Math.max(50, Math.min(300, targets.net));
    targets.sec = Math.max(0,  Math.min(100, targets.sec));

    tickCount++;
  }

  function lerpVal(key, alpha = 0.02) {
    displayed[key] += (targets[key] - displayed[key]) * alpha;
    if (key === 'cpu') return Math.max(15, Math.min(100, displayed[key]));
    if (key === 'ram') return Math.max(30, Math.min(100, displayed[key]));
    if (key === 'net') return Math.max(50, Math.min(300, displayed[key]));
    return Math.max(0, Math.min(100, displayed[key]));
  }

  function push(key, val) {
    if (key === 'cpu') val = Math.max(15, Math.min(100, val));
    else if (key === 'ram') val = Math.max(30, Math.min(100, val));
    else if (key === 'net') val = Math.max(50, Math.min(300, val));
    else val = Math.max(0, Math.min(100, val));
    history[key].push(val);
    if (history[key].length > MAX_PTS) history[key].shift();
  }

  // ----------------------------------------------------------------
  //  Line Graph
  // ----------------------------------------------------------------
  function initLine() {
    lineCanvas = document.getElementById('vis-line-canvas');
    if (!lineCanvas) return;
    lineCanvas.width  = lineCanvas.offsetWidth  || 700;
    lineCanvas.height = lineCanvas.offsetHeight || 180;
    lineCtx = lineCanvas.getContext('2d');
  }

  function drawLine() {
    if (!lineCtx || !lineCanvas) return;
    const W = lineCanvas.width, H = lineCanvas.height;
    lineCtx.clearRect(0, 0, W, H);

    // Background grid
    lineCtx.save();
    lineCtx.strokeStyle = 'rgba(0,245,255,0.06)';
    lineCtx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const y = (H / 5) * i;
      lineCtx.beginPath(); lineCtx.moveTo(0, y); lineCtx.lineTo(W, y); lineCtx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      const x = (W / 8) * i;
      lineCtx.beginPath(); lineCtx.moveTo(x, 0); lineCtx.lineTo(x, H); lineCtx.stroke();
    }
    lineCtx.restore();

    const series = [
      { key: 'cpu', color: '#00f5ff', max: 100 },
      { key: 'ram', color: '#bf00ff', max: 100 },
      { key: 'net', color: '#00ff88', max: 300 },
    ];

    series.forEach(({ key, color, max }) => {
      const data = history[key];
      if (data.length < 2) return;

      const step = W / (MAX_PTS - 1);

      // Area fill
      lineCtx.save();
      lineCtx.beginPath();
      data.forEach((v, i) => {
        const x = (i + MAX_PTS - data.length) * step;
        const y = H - (v / max) * (H - 24) - 12;
        i === 0 ? lineCtx.moveTo(x, y) : lineCtx.lineTo(x, y);
      });
      const lastX = (data.length - 1 + MAX_PTS - data.length) * step;
      lineCtx.lineTo(lastX, H);
      lineCtx.lineTo((MAX_PTS - data.length) * step, H);
      lineCtx.closePath();
      const grad = lineCtx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, color + '22');
      grad.addColorStop(1, color + '00');
      lineCtx.fillStyle = grad;
      lineCtx.fill();

      // Line
      lineCtx.beginPath();
      lineCtx.strokeStyle = color;
      lineCtx.lineWidth = 2;
      lineCtx.shadowBlur = 10;
      lineCtx.shadowColor = color;
      lineCtx.lineJoin = 'round';
      data.forEach((v, i) => {
        const x = (i + MAX_PTS - data.length) * step;
        const y = H - (v / max) * (H - 24) - 12;
        i === 0 ? lineCtx.moveTo(x, y) : lineCtx.lineTo(x, y);
      });
      lineCtx.stroke();
      lineCtx.shadowBlur = 0;
      lineCtx.restore();
    });
  }

  // ----------------------------------------------------------------
  //  Radial / Arc Chart
  // ----------------------------------------------------------------
  function initRadial() {
    radCanvas = document.getElementById('vis-radial-canvas');
    if (!radCanvas) return;
    const size = Math.min(radCanvas.offsetWidth, radCanvas.offsetHeight) || 220;
    radCanvas.width  = size;
    radCanvas.height = size;
    radCtx = radCanvas.getContext('2d');
  }

  function drawRadial() {
    if (!radCtx || !radCanvas) return;
    const W = radCanvas.width, H = radCanvas.height;
    const cx = W / 2, cy = H / 2;
    radCtx.clearRect(0, 0, W, H);

    const rings = [
      { key: 'cpu', color: '#00f5ff', r: cx * 0.85, max: 100 },
      { key: 'ram', color: '#bf00ff', r: cx * 0.66, max: 100 },
      { key: 'net', color: '#00ff88', r: cx * 0.47, max: 300 },
      { key: 'sec', color: '#ff6600', r: cx * 0.28, max: 100 },
    ];

    rings.forEach(({ key, color, r, max }) => {
      const val = history[key][history[key].length - 1] || (key === 'net' ? 150 : 50);
      const start = -Math.PI / 2;
      const end   = start + (val / max) * Math.PI * 2;

      radCtx.beginPath();
      radCtx.arc(cx, cy, r, 0, Math.PI * 2);
      radCtx.strokeStyle = 'rgba(255,255,255,0.05)';
      radCtx.lineWidth = 7;
      radCtx.stroke();

      radCtx.beginPath();
      radCtx.arc(cx, cy, r, start, end);
      radCtx.strokeStyle = color;
      radCtx.lineWidth = 7;
      radCtx.lineCap = 'round';
      radCtx.shadowBlur = 14;
      radCtx.shadowColor = color;
      radCtx.stroke();
      radCtx.shadowBlur = 0;

      const dotX = cx + Math.cos(end) * r;
      const dotY = cy + Math.sin(end) * r;
      radCtx.beginPath();
      radCtx.arc(dotX, dotY, 4, 0, Math.PI * 2);
      radCtx.fillStyle = '#ffffff';
      radCtx.shadowBlur = 8;
      radCtx.shadowColor = color;
      radCtx.fill();
      radCtx.shadowBlur = 0;
    });

    radCtx.fillStyle = '#00f5ff';
    radCtx.font = 'bold 13px "JetBrains Mono"';
    radCtx.textAlign = 'center';
    radCtx.shadowBlur = 8;
    radCtx.shadowColor = '#00f5ff';
    radCtx.fillText('NEXUS', cx, cy - 6);
    radCtx.shadowBlur = 0;
    radCtx.fillStyle = 'rgba(255,255,255,0.45)';
    radCtx.font = '10px "JetBrains Mono"';
    radCtx.fillText('CORE', cx, cy + 10);
  }

  // ----------------------------------------------------------------
  //  Node Graph — with dragging
  // ----------------------------------------------------------------
  function initNodes() {
    nodeCanvas = document.getElementById('vis-node-canvas');
    if (!nodeCanvas) return;
    nodeCanvas.width  = nodeCanvas.offsetWidth  || 700;
    nodeCanvas.height = nodeCanvas.offsetHeight || 240;
    nodeCtx = nodeCanvas.getContext('2d', { alpha: true });

    const LABELS = ['NEXUS','CORE','NODE','HUB','RELAY','GRID','SEC','AI','UPLINK','FORGE','VAULT','PULSE'];
    const COLORS = ['#00f5ff','#bf00ff','#00ff88','#ff00aa','#ff6600'];
    nodes = Array.from({ length: 18 }, (_, i) => ({
      x:    Math.random() * nodeCanvas.width,
      y:    Math.random() * nodeCanvas.height,
      vx:   (Math.random() - 0.5) * 0.4,
      vy:   (Math.random() - 0.5) * 0.4,
      r:    Math.random() * 4 + 4,
      pulse: Math.random() * Math.PI * 2,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      label: LABELS[i % LABELS.length] + '-' + Math.floor(Math.random() * 99).toString().padStart(2, '0'),
      dragged: false,
    }));

    // Mouse drag support
    nodeCanvas.addEventListener('pointerdown', onNodePointerDown);
    nodeCanvas.addEventListener('pointermove', onNodePointerMove);
    nodeCanvas.addEventListener('pointerup',   onNodePointerUp);
    nodeCanvas.addEventListener('pointerleave', onNodePointerUp);
  }

  function getNodeAt(cx, cy) {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      const dist = Math.hypot(cx - n.x, cy - n.y);
      if (dist <= n.r + 8) return n;
    }
    return null;
  }

  function getCanvasPos(e) {
    const rect = nodeCanvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (nodeCanvas.width  / rect.width),
      y: (e.clientY - rect.top)  * (nodeCanvas.height / rect.height),
    };
  }

  function onNodePointerDown(e) {
    const pos = getCanvasPos(e);
    const n = getNodeAt(pos.x, pos.y);
    if (n) {
      dragNode = n;
      dragOffX = pos.x - n.x;
      dragOffY = pos.y - n.y;
      n.dragged = true;
      n.vx = 0; n.vy = 0;
      nodeCanvas.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
  }

  function onNodePointerMove(e) {
    if (!dragNode) return;
    const pos = getCanvasPos(e);
    dragNode.x = Math.max(dragNode.r, Math.min(nodeCanvas.width  - dragNode.r, pos.x - dragOffX));
    dragNode.y = Math.max(dragNode.r, Math.min(nodeCanvas.height - dragNode.r, pos.y - dragOffY));
    e.preventDefault();
  }

  function onNodePointerUp(e) {
    if (dragNode) {
      // Give it a gentle push in the direction of drag momentum
      dragNode.vx = (Math.random() - 0.5) * 0.4;
      dragNode.vy = (Math.random() - 0.5) * 0.4;
      dragNode.dragged = false;
      dragNode = null;
    }
  }

  function drawNodes() {
    if (!nodeCtx || !nodeCanvas || !nodes.length) return;
    const W = nodeCanvas.width, H = nodeCanvas.height;
    nodeCtx.clearRect(0, 0, W, H);

    // Move nodes (skip dragged node)
    nodes.forEach(n => {
      if (n.dragged) return;
      n.x += n.vx; n.y += n.vy; n.pulse += 0.04;
      if (n.x < n.r || n.x > W - n.r) n.vx *= -1;
      if (n.y < n.r || n.y > H - n.r) n.vy *= -1;
    });

    // Connections
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 170) {
          const alpha = (1 - dist / 170) * 0.35;
          nodeCtx.beginPath();
          nodeCtx.moveTo(a.x, a.y);
          nodeCtx.lineTo(b.x, b.y);
          nodeCtx.strokeStyle = `rgba(0,245,255,${alpha})`;
          nodeCtx.lineWidth = 1;
          nodeCtx.stroke();

          if (Math.random() < 0.003) {
            const t = (Date.now() % 1500) / 1500;
            nodeCtx.beginPath();
            nodeCtx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 2.5, 0, Math.PI * 2);
            nodeCtx.fillStyle = '#ffffff';
            nodeCtx.shadowBlur = 6;
            nodeCtx.shadowColor = a.color;
            nodeCtx.fill();
            nodeCtx.shadowBlur = 0;
          }
        }
      }
    }

    // Nodes
    nodes.forEach(n => {
      const r = n.r + Math.sin(n.pulse) * 1.5;

      // Glow halo
      nodeCtx.beginPath();
      nodeCtx.arc(n.x, n.y, r + 8, 0, Math.PI * 2);
      const g = nodeCtx.createRadialGradient(n.x, n.y, r, n.x, n.y, r + 10);
      g.addColorStop(0, n.color + '44');
      g.addColorStop(1, 'transparent');
      nodeCtx.fillStyle = g;
      nodeCtx.fill();

      // Drag indicator ring
      if (n.dragged) {
        nodeCtx.beginPath();
        nodeCtx.arc(n.x, n.y, r + 14, 0, Math.PI * 2);
        nodeCtx.strokeStyle = n.color + '88';
        nodeCtx.lineWidth = 1.5;
        nodeCtx.setLineDash([4, 3]);
        nodeCtx.stroke();
        nodeCtx.setLineDash([]);
      }

      // Core dot
      nodeCtx.beginPath();
      nodeCtx.arc(n.x, n.y, r, 0, Math.PI * 2);
      nodeCtx.fillStyle = n.color;
      nodeCtx.shadowBlur = 12;
      nodeCtx.shadowColor = n.color;
      nodeCtx.fill();
      nodeCtx.shadowBlur = 0;

      // Crisp label — use two passes: dark bg stroke then white fill
      const labelY = n.y - r - 7;
      nodeCtx.font = 'bold 9px "JetBrains Mono", monospace';
      nodeCtx.textAlign = 'center';
      nodeCtx.textBaseline = 'bottom';

      // Shadow/stroke for readability
      nodeCtx.strokeStyle = 'rgba(0,0,0,0.85)';
      nodeCtx.lineWidth = 3;
      nodeCtx.lineJoin = 'round';
      nodeCtx.strokeText(n.label, n.x, labelY);

      // Fill text
      nodeCtx.fillStyle = '#e0f8ff';
      nodeCtx.shadowBlur = 0;
      nodeCtx.fillText(n.label, n.x, labelY);
      nodeCtx.textBaseline = 'alphabetic';
    });
  }

  // ----------------------------------------------------------------
  //  Main loop
  // ----------------------------------------------------------------
  let lastTime = 0;

  function tick(timestamp) {
    if (!animRunning) return;

    // Generate targets every frame — targets drift continuously so graph never flatlines
    genTargets();

    // Smoothly lerp displayed values toward the continuously-moving targets
    // CPU/Net catch up faster to show realistic jagged spikes, RAM/Sec slower
    const cpu = lerpVal('cpu', 0.02);
    const ram = lerpVal('ram', 0.015);
    const net = lerpVal('net', 0.03);
    const sec = lerpVal('sec', 0.008);

    // Push to history every ~2 frames (~33ms at 60fps) — realistic continuous scroll speed
    if (!tick._histTick) tick._histTick = 0;
    tick._histTick++;
    if (tick._histTick % 2 === 0) {
      push('cpu', cpu); push('ram', ram);
      push('net', net); push('sec', sec);
    }

    // Update stat displays with smooth values
    const el = id => document.getElementById(id);
    if (el('vis-cpu-val')) el('vis-cpu-val').textContent = cpu.toFixed(1) + '%';
    if (el('vis-ram-val')) el('vis-ram-val').textContent = ram.toFixed(1) + '%';
    if (el('vis-net-val')) el('vis-net-val').textContent = net.toFixed(0) + ' MB/s';
    if (el('vis-sec-val')) el('vis-sec-val').textContent = sec.toFixed(1) + '%';

    drawLine();
    drawRadial();
    drawNodes();

    animFrame = requestAnimationFrame(tick);
  }

  function start() {
    if (!initialized) {
      initialized = true;
      setTimeout(() => {
        initLine();
        initRadial();
        initNodes();
        animRunning = true;
        // Pre-simulate frames to build up a realistic initial history
        for (let i = 0; i < MAX_PTS * 2; i++) {
          genTargets();
          const c = lerpVal('cpu', 0.02);
          const r = lerpVal('ram', 0.015);
          const n = lerpVal('net', 0.03);
          const s = lerpVal('sec', 0.008);
          if (i % 2 === 0) {
            push('cpu', c); push('ram', r); push('net', n); push('sec', s);
          }
        }
        animFrame = requestAnimationFrame(tick);
      }, 80);
    } else if (!animRunning) {
      animRunning = true;
      animFrame = requestAnimationFrame(tick);
    }
  }

  function stop() {
    animRunning = false;
    if (animFrame) cancelAnimationFrame(animFrame);
  }

  return { start, stop };
})();
