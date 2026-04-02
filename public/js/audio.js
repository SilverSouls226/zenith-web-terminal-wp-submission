/**
 * ZENITH Audio Engine
 * Web Audio API-based sound effects for interaction feedback
 */
const ZenithAudio = (() => {
  let ctx = null;
  let enabled = true;

  function getCtx() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) {}
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function playTone(freq, type, duration, volume = 0.08, rampDown = true) {
    if (!enabled) return;
    const c = getCtx(); if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain); gain.connect(c.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    gain.gain.setValueAtTime(volume, c.currentTime);
    if (rampDown) gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.start(c.currentTime);
    osc.stop(c.currentTime + duration);
  }

  function playKeyClick() {
    if (!enabled) return;
    const c = getCtx(); if (!c) return;
    const buf = c.createBuffer(1, c.sampleRate * 0.03, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.006));
    }
    const src = c.createBufferSource();
    const gain = c.createGain();
    src.buffer = buf;
    gain.gain.value = 0.06;
    src.connect(gain); gain.connect(c.destination);
    src.start();
  }

  function playBeep()    { playTone(880, 'sine', 0.12, 0.07); }
  function playError()   { playTone(220, 'sawtooth', 0.25, 0.06); setTimeout(() => playTone(180, 'sawtooth', 0.2, 0.05), 120); }
  function playSuccess() { playTone(660, 'sine', 0.12); setTimeout(() => playTone(880, 'sine', 0.15), 100); setTimeout(() => playTone(1320,'sine',0.2), 200); }
  function playBoot()    {
    [220,330,440,660,880,1100].forEach((f,i) => setTimeout(() => playTone(f,'sine',0.25,0.05), i*120));
  }
  function playAlert()   { playTone(440,'square',0.1,0.04); setTimeout(()=>playTone(440,'square',0.1,0.04),200); setTimeout(()=>playTone(550,'sine',0.2,0.05),400); }
  function playClick()   { playTone(1200,'sine',0.05,0.05); }
  function playGlitch()  {
    for (let i = 0; i < 8; i++) {
      setTimeout(() => playTone(Math.random()*2000+100,'sawtooth',0.06,0.04), i*60);
    }
  }

  function toggle() { enabled = !enabled; return enabled; }

  return { playKeyClick, playBeep, playError, playSuccess, playBoot, playAlert, playClick, playGlitch, toggle, isEnabled: () => enabled };
})();
