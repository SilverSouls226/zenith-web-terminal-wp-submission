/**
 * ZENITH Particle Engine
 * Canvas-based animated particle field with floating texts and network graph
 */

// ---- MAIN PARTICLE CANVAS ----
const ParticleEngine = (() => {
  let canvas, ctx, particles = [], width, height, mouse = { x: 0, y: 0 };
  const PARTICLE_COUNT = 120;

  function init() {
    canvas = document.getElementById('particle-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resize();
    for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(createParticle(true));
    window.addEventListener('resize', resize);
    loop();
  }

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function createParticle(random = false) {
    const colors = ['rgba(0,245,255,', 'rgba(191,0,255,', 'rgba(255,0,170,', 'rgba(0,255,136,'];
    const col = colors[Math.floor(Math.random() * colors.length)];
    const size = Math.random() * 2 + 0.4;
    return {
      x: random ? Math.random() * width : Math.random() * width,
      y: random ? Math.random() * height : height + 10,
      vx: (Math.random() - 0.5) * 0.3,
      vy: -(Math.random() * 0.5 + 0.1),
      size,
      alpha: Math.random() * 0.6 + 0.1,
      color: col,
      life: 0,
      maxLife: Math.random() * 400 + 200,
      twinkle: Math.random() * Math.PI * 2,
      twinkleSpeed: Math.random() * 0.04 + 0.01,
    };
  }

  function updateMouse(x, y) { mouse.x = x; mouse.y = y; }

  function loop() {
    ctx.clearRect(0, 0, width, height);

    // Subtle parallax shift
    const shiftX = (mouse.x / width - 0.5) * 12;
    const shiftY = (mouse.y / height - 0.5) * 8;

    particles.forEach((p, i) => {
      p.twinkle += p.twinkleSpeed;
      p.life++;
      p.x += p.vx + shiftX * 0.001;
      p.y += p.vy + shiftY * 0.001;

      const fadeIn  = Math.min(1, p.life / 40);
      const fadeOut = Math.min(1, (p.maxLife - p.life) / 40);
      const twinkle = 0.5 + 0.5 * Math.sin(p.twinkle);
      const alpha   = p.alpha * fadeIn * fadeOut * twinkle;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `${p.color}${alpha})`;
      ctx.shadowBlur = p.size * 6;
      ctx.shadowColor = `${p.color}0.8)`;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Replace dead particles
      if (p.life >= p.maxLife || p.y < -10 || p.x < -20 || p.x > width + 20) {
        particles[i] = createParticle();
      }
    });

    // Draw connecting lines between nearby particles
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 90) {
          const a = (1 - dist / 90) * 0.08;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(0,245,255,${a})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(loop);
  }

  return { init, updateMouse };
})();

// ---- NETWORK GRAPH ----
const NetGraph = (() => {
  let canvas, ctx, points = [], width = 220, height = 70;
  const MAX_POINTS = 40;
  let autoTick = 0;
  let lastAutoTime = 0;
  const AUTO_INTERVAL = 800; // ms between autonomous data points

  function init() {
    canvas = document.getElementById('net-graph');
    if (!canvas) return;
    // Defer one rAF so the sidebar is laid out and offsetWidth is valid
    requestAnimationFrame(() => {
      // Set internal canvas resolution to match CSS display width
      const w = canvas.offsetWidth;
      canvas.width  = w > 0 ? w : 220;
      canvas.height = 70;
      width  = canvas.width;
      height = canvas.height;
      // Get context AFTER setting dimensions (resetting width invalidates old ctx)
      ctx = canvas.getContext('2d');
      // Pre-fill with smooth initial data
      for (let i = 0; i < MAX_POINTS; i++) {
        const t = i / MAX_POINTS;
        points.push(0.35 + Math.sin(t * Math.PI * 3) * 0.28 + (Math.random() - 0.5) * 0.06);
      }
      loop(0);
    });
  }

  function addPoint(v) {
    // External updates still accepted but blended smoothly
    const last = points[points.length - 1] || 0.5;
    const target = Math.min(1, Math.max(0, v));
    // Smooth approach: intermediate step
    points.push(last + (target - last) * 0.6);
    if (points.length > MAX_POINTS) points.shift();
  }

  function autoAddPoint(timestamp) {
    // On first call (timestamp===0) or once AUTO_INTERVAL has elapsed, add a point
    if (timestamp === 0 || timestamp - lastAutoTime >= AUTO_INTERVAL) {
      if (timestamp > 0) lastAutoTime = timestamp;
      autoTick++;
      const newVal = 0.35
        + Math.sin(autoTick * 0.18) * 0.22
        + Math.cos(autoTick * 0.11) * 0.12
        + (Math.random() - 0.5) * 0.04;
      const last = points[points.length - 1] || 0.5;
      const clamped = Math.min(0.97, Math.max(0.04, newVal));
      points.push(last + (clamped - last) * 0.55);
      if (points.length > MAX_POINTS) points.shift();
    }
  }

  function loop(timestamp) {
    if (!ctx) return;
    autoAddPoint(timestamp);
    ctx.clearRect(0, 0, width, height);

    const step = width / (MAX_POINTS - 1);

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, 'rgba(0,245,255,0.05)');
    bg.addColorStop(1, 'transparent');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Download line fill
    ctx.beginPath();
    ctx.moveTo(0, height - (points[0] || 0) * (height - 10));
    for (let i = 1; i < points.length; i++) {
      const x = i * step;
      const y = height - (points[i] || 0) * (height - 10);
      const prev = { x: (i - 1) * step, y: height - (points[i - 1] || 0) * (height - 10) };
      const cpx = (prev.x + x) / 2;
      ctx.bezierCurveTo(cpx, prev.y, cpx, y, x, y);
    }
    const fillGrad = ctx.createLinearGradient(0, 0, 0, height);
    fillGrad.addColorStop(0, 'rgba(0,245,255,0.25)');
    fillGrad.addColorStop(1, 'transparent');
    ctx.lineTo(width, height); ctx.lineTo(0, height); ctx.closePath();
    ctx.fillStyle = fillGrad; ctx.fill();

    // Download line stroke
    ctx.beginPath();
    ctx.moveTo(0, height - (points[0] || 0) * (height - 10));
    for (let i = 1; i < points.length; i++) {
      const x = i * step;
      const y = height - (points[i] || 0) * (height - 10);
      const prev = { x: (i - 1) * step, y: height - (points[i - 1] || 0) * (height - 10) };
      const cpx = (prev.x + x) / 2;
      ctx.bezierCurveTo(cpx, prev.y, cpx, y, x, y);
    }
    ctx.strokeStyle = 'rgba(0,245,255,0.85)';
    ctx.lineWidth = 1.5;
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#00f5ff';
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Upload line (pink, offset and smoothed)
    const uploadPoints = points.map(p => p * 0.38 + 0.06);
    ctx.beginPath();
    ctx.moveTo(0, height - uploadPoints[0] * (height - 10));
    for (let i = 1; i < uploadPoints.length; i++) {
      const x = i * step;
      const y = height - uploadPoints[i] * (height - 10);
      const prev = { x: (i - 1) * step, y: height - uploadPoints[i - 1] * (height - 10) };
      const cpx = (prev.x + x) / 2;
      ctx.bezierCurveTo(cpx, prev.y, cpx, y, x, y);
    }
    ctx.strokeStyle = 'rgba(255,0,170,0.6)';
    ctx.lineWidth = 1;
    ctx.shadowBlur = 5;
    ctx.shadowColor = '#ff00aa';
    ctx.stroke();
    ctx.shadowBlur = 0;

    requestAnimationFrame(loop);
  }

  return { init, addPoint };
})();

// ---- FLOATING BACKGROUND TEXTS ----
const BgTexts = (() => {
  const words = ['SYSTEM', 'DATA', 'ACCESS', 'NEXUS', 'ZENITH', 'CORE', 'NETWORK', 'SECURE', 'UPLINK', 'QUANTUM', 'OMEGA', 'NODE', 'MATRIX', 'STREAM', 'CIPHER', 'PULSE', 'GRID', 'VECTOR'];
  let container;
  let active = [];

  function spawn() {
    if (!container) return;
    if (active.length > 12) return;
    const el = document.createElement('div');
    el.className = 'bg-float-text';
    el.textContent = words[Math.floor(Math.random() * words.length)];
    el.style.left = `${Math.random() * 90}%`;
    el.style.bottom = `-5%`;
    const dur = Math.random() * 20 + 15;
    el.style.animationDuration = `${dur}s`;
    el.style.fontSize = `${Math.random() * 1.5 + 0.8}rem`;
    el.style.opacity = `${Math.random() * 0.12 + 0.03}`;
    container.appendChild(el);
    active.push(el);
    el.addEventListener('animationend', () => {
      el.remove();
      active = active.filter(a => a !== el);
    });
  }

  function init() {
    container = document.getElementById('bg-texts');
    if (!container) return;
    // Spawn initial batch
    for (let i = 0; i < 6; i++) {
      setTimeout(spawn, i * 1200);
    }
    setInterval(spawn, 2500);
  }

  return { init };
})();

// ---- PLAY CANVAS ANIMATION ----
const PlayAnimation = (() => {
  let canvas, ctx, running = false, frame = 0;

  function start() {
    canvas = document.getElementById('play-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    running = true;
    frame = 0;
    loop();
  }

  function stop() {
    running = false;
  }

  function loop() {
    if (!running) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cx = canvas.width / 2, cy = canvas.height / 2;
    const count = 8;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + frame * 0.02;
      const r = 80 + Math.sin(frame * 0.04 + i) * 40;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      const size = 8 + Math.sin(frame * 0.06 + i * 0.8) * 5;
      const colors = ['#00f5ff','#bf00ff','#ff00aa','#00ff88','#ffdd00'];
      const col = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.shadowBlur = 30;
      ctx.shadowColor = col;
      ctx.fill();
      ctx.shadowBlur = 0;
      // Trail line
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.strokeStyle = `${col}88`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Expanding rings
    for (let r = 0; r < 3; r++) {
      const radius = ((frame * 2 + r * 70) % 300) + 20;
      const alpha = 1 - radius / 320;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,245,255,${alpha * 0.4})`;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#00f5ff';
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    requestAnimationFrame(loop);
  }

  return { start, stop };
})();

window.ParticleEngine = ParticleEngine;
window.NetGraph = NetGraph;
window.BgTexts = BgTexts;
