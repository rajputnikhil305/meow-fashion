const { spawn } = require('node:child_process');

const isWin = process.platform === 'win32';

const spawnNpm = (args, label) => {
  const child = isWin
    ? spawn('cmd.exe', ['/c', 'npm', ...args], { stdio: 'inherit' })
    : spawn('npm', args, { stdio: 'inherit' });

  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${label}] exited with code ${code}`);
    }
  });

  return child;
};

console.log('Starting THE MEOW FASHION backend (port 5000) and frontend (http://localhost:5173)...');

const serverProc = spawnNpm(['--prefix', 'server', 'run', 'dev'], 'server');
const frontendProc = spawnNpm(['--prefix', 'frontend', 'run', 'dev'], 'frontend');

const shutdown = () => {
  serverProc.kill();
  frontendProc.kill();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
