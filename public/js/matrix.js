/**
 * ZENITH Matrix Rain Engine
 * Full-screen canvas rain with click interactivity
 */
const MatrixView = (() => {
  let canvas, ctx;
  let running = false;
  let cols = [];
  let intervalId = null;
  let speedMode = 0;   // 0=normal 1=fast 2=ultra
  let colorMode = 0;   // 0=green 1=cyan 2=pink 3=purple

  const fontSize = 14;
  const speedModes = [55, 28, 12];
  const colorPalettes = [
    { bright: '#00ff41', dim: '#003b00',   bg: 'rgba(0,5,0,0.05)',    name: 'GREEN'  },
    { bright: '#00f5ff', dim: '#003b3b',   bg: 'rgba(0,5,10,0.05)',   name: 'CYAN'   },
    { bright: '#ff00aa', dim: '#3b0025',   bg: 'rgba(10,0,5,0.05)',   name: 'PINK'   },
    { bright: '#bf00ff', dim: '#1a003b',   bg: 'rgba(5,0,10,0.05)',   name: 'PURPLE' },
  ];

  const charSet = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ZENITHΑΒΓΔ∅∞Ψ';

  function resize() {
    if (!canvas) return;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx = canvas.getContext('2d');
    const numCols = Math.floor(canvas.width / fontSize);
    cols = Array.from({ length: numCols }, () =>
      Math.floor(Math.random() * (canvas.height / fontSize))
    );
  }

  function draw() {
    if (!ctx || !running) return;
    const pal = colorPalettes[colorMode];

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = `${fontSize}px 'JetBrains Mono', monospace`;

    for (let i = 0; i < cols.length; i++) {
      const char = charSet[Math.floor(Math.random() * charSet.length)];
      const x = i * fontSize;
      const y = cols[i] * fontSize;

      // Bright leading character
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 8;
      ctx.shadowColor = pal.bright;
      ctx.fillText(char, x, y);

      // Normal colored char below
      ctx.fillStyle = pal.bright;
      ctx.shadowBlur = 4;
      ctx.shadowColor = pal.bright;
      ctx.fillText(charSet[Math.floor(Math.random() * charSet.length)], x, y + fontSize);
      ctx.shadowBlur = 0;

      if (cols[i] * fontSize > canvas.height && Math.random() > 0.975) {
        cols[i] = 0;
      }
      cols[i]++;
    }
  }

  function loop() {
    if (!running) return;
    draw();
    intervalId = setTimeout(loop, speedModes[speedMode]);
  }

  function restart() {
    clearTimeout(intervalId);
    loop();
  }

  function showLabel(text) {
    const el = document.getElementById('matrix-label');
    if (!el) return;
    el.textContent = text;
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
    clearTimeout(el._t);
    el._t = setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-10px)';
    }, 1800);
  }

  function init() {
    canvas = document.getElementById('matrix-canvas');
    if (!canvas) return;
    resize();
    window.addEventListener('resize', resize);

    // Single click — cycle speed
    canvas.addEventListener('click', (e) => {
      // Don't fire if clicking on overlay terminal
      if (e.target.closest('#matrix-terminal-overlay')) return;
      speedMode = (speedMode + 1) % speedModes.length;
      const labels = ['NORMAL', 'FAST', 'ULTRA'];
      showLabel(`⚡ SPEED: ${labels[speedMode]}`);
      restart();
    });

    // Double click — cycle colors
    canvas.addEventListener('dblclick', (e) => {
      if (e.target.closest('#matrix-terminal-overlay')) return;
      colorMode = (colorMode + 1) % colorPalettes.length;
      showLabel(`🎨 COLOR: ${colorPalettes[colorMode].name}`);
    });
  }

  function start() {
    if (!canvas) init();
    if (!running) {
      running = true;
      resize();
      loop();
    }
  }

  function stop() {
    running = false;
    clearTimeout(intervalId);
  }

  return { init, start, stop };
})();
