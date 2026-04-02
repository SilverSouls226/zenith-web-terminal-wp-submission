const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Fake system messages
const systemMessages = [
  "ZENITH CORE: All systems nominal. Stability index 99.2%",
  "NEXUS-ENGINE: Neural pathway synchronization complete.",
  "FIREWALL-DELTA: 47 intrusion attempts blocked this cycle.",
  "QUANTUM-ROUTER: Packet compression ratio at 87.4%",
  "SENTINEL-AI: Behavioral anomaly scan complete. No threats found.",
  "MEMORY-FORGE: Defragmentation cycle finished. +12% throughput.",
  "CORE-SYNC: Distributed node mesh realigned across 14 sectors.",
  "PULSE-MONITOR: Biometric authentication tokens refreshed.",
  "ARCHIVE-NODE: 3.2TB compressed to cold storage successfully.",
  "ZENITH-UPLINK: Satellite link latency: 4ms. Signal: 100%",
  "DARK-PROTOCOL: Encryption keys rotated. AES-512 active.",
  "GRID-SIGNAL: Power grid load balancing optimized.",
  "SYSTEM-LOG: Autonomous repair sequence initiated on module 7.",
  "NEXUS-AI: Predictive threat model updated with 9421 new signatures.",
  "TIME-CORE: Chrono-sync drift corrected. ΔT=0.0003ms",
];

// Simulated dynamic data
function generateCpuUsage() {
  const base = 35 + Math.random() * 20;
  const spike = Math.random() > 0.85 ? Math.random() * 40 : 0;
  return Math.min(98, +(base + spike).toFixed(1));
}

function generateRamUsage() {
  return +(50 + Math.random() * 25).toFixed(1);
}

function generateNetworkActivity() {
  return {
    download: +(Math.random() * 800 + 100).toFixed(1),
    upload: +(Math.random() * 200 + 20).toFixed(1),
    latency: Math.floor(Math.random() * 12 + 2),
    packets: Math.floor(Math.random() * 5000 + 1000),
  };
}

// GET /status — returns fake system data
app.get('/status', (req, res) => {
  const cpu = generateCpuUsage();
  const ram = generateRamUsage();
  const network = generateNetworkActivity();
  const uptime = process.uptime();

  res.json({
    status: 'ONLINE',
    timestamp: new Date().toISOString(),
    system: {
      cpu: {
        usage: cpu,
        cores: 16,
        temperature: +(45 + cpu * 0.3).toFixed(1),
        model: 'ZENITH-X HYPERCORE 9000',
      },
      ram: {
        usage: ram,
        total: '64GB',
        used: `${(64 * ram / 100).toFixed(1)}GB`,
        available: `${(64 * (100 - ram) / 100).toFixed(1)}GB`,
      },
      network,
      uptime: Math.floor(uptime),
      security: {
        level: 'MAXIMUM',
        firewall: 'ACTIVE',
        intrusions_blocked: Math.floor(Math.random() * 50 + 10),
        encryption: 'AES-512',
      },
      processes: Math.floor(Math.random() * 80 + 120),
      version: 'ZENITH-OS v7.4.2-OMEGA',
    },
  });
});

// GET /message — returns a random system message
app.get('/message', (req, res) => {
  const message = systemMessages[Math.floor(Math.random() * systemMessages.length)];
  res.json({
    message,
    priority: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'][Math.floor(Math.random() * 4)],
    source: 'ZENITH-CORE',
    timestamp: new Date().toISOString(),
    id: `MSG-${Date.now().toString(36).toUpperCase()}`,
  });
});

// GET /logs — stream of fake log lines
app.get('/logs', (req, res) => {
  const logs = Array.from({ length: 10 }, (_, i) => ({
    level: ['INFO', 'WARN', 'ERROR', 'DEBUG'][Math.floor(Math.random() * 4)],
    timestamp: new Date(Date.now() - i * 2000).toISOString(),
    message: systemMessages[Math.floor(Math.random() * systemMessages.length)],
    module: ['CORE', 'NET', 'SEC', 'MEM', 'CPU'][Math.floor(Math.random() * 5)],
  }));
  res.json({ logs });
});

app.listen(PORT, () => {
  console.log(`\x1b[36m╔════════════════════════════════════╗\x1b[0m`);
  console.log(`\x1b[36m║   ZENITH Terminal Playground       ║\x1b[0m`);
  console.log(`\x1b[36m║   Server running on port ${PORT}      ║\x1b[0m`);
  console.log(`\x1b[36m╚════════════════════════════════════╝\x1b[0m`);
  console.log(`\x1b[32m✓ Open: http://localhost:${PORT}\x1b[0m\n`);
});
