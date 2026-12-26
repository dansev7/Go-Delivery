// Starts the development servers. Ctrl+C stops whatever this terminal started.
//
//   node scripts/dev.mjs web           backend + admin + restaurant together
//   node scripts/dev.mjs backend       http://localhost:5000
//   node scripts/dev.mjs admin         http://localhost:5173
//   node scripts/dev.mjs restaurant    http://localhost:5174
//   node scripts/dev.mjs client        customer app for the Android emulator
//   node scripts/dev.mjs rider         rider app for the Android emulator
//
// Mobile options:
//   --device            use this computer's LAN address (physical phone on the same Wi-Fi)
//   --ip 192.168.1.20   same, with an explicit address
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [target, ...options] = process.argv.slice(2);

const SERVERS = {
  backend: ['Final_Backend', 'npm run dev'],
  // Fixed ports: the backend's CORS list only allows these origins
  admin: ['Admin Panel/admin_panel', 'npm run dev -- --port 5173 --strictPort'],
  restaurant: ['Restaurant Panel/restaurant_panel', 'npm run dev -- --port 5174 --strictPort'],
};
const MOBILE = { client: 8081, rider: 8082 };

function lanAddress() {
  const virtual = /vethernet|wsl|virtualbox|vmware|docker|hyper-v|loopback|tailscale|zerotier/i;
  const found = Object.entries(os.networkInterfaces())
    .filter(([name]) => !virtual.test(name))
    .flatMap(([, addresses]) => addresses)
    .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))
    .map((a) => a.address);
  return found.find((address) => address.startsWith('192.168.')) || found[0];
}

function start(dir, command, env = {}) {
  const child = spawn(command, { cwd: path.join(root, dir), stdio: 'inherit', shell: true, env: { ...process.env, ...env } });
  child.on('exit', (code) => {
    if (code) process.exitCode = code;
  });
}

process.on('SIGINT', () => {}); // the children receive Ctrl+C too; exit once they have

if (target === 'web') {
  for (const [dir, command] of Object.values(SERVERS)) start(dir, command);
} else if (SERVERS[target]) {
  start(...SERVERS[target]);
} else if (MOBILE[target]) {
  let host = '10.0.2.2'; // the Android emulator's name for this computer
  if (options.includes('--ip')) host = options[options.indexOf('--ip') + 1];
  else if (options.includes('--device')) host = lanAddress();
  if (!host) {
    console.error('No LAN address found. Pass one with --ip <address>.');
    process.exit(1);
  }
  const apiUrl = `http://${host}:5000/api`;
  console.log(`${target}: API ${apiUrl}`);
  // A real environment variable takes priority over the app's .env file
  start(target, `npx expo start --go --port ${MOBILE[target]}`, { EXPO_PUBLIC_API_URL: apiUrl });
} else {
  console.error('Usage: node scripts/dev.mjs <web|backend|admin|restaurant|client|rider> [--device | --ip <address>]');
  process.exit(1);
}
