// Starts the development servers. Ctrl+C stops whatever this terminal started.
//
//   node scripts/dev.mjs web           API, customer website and both dashboards
//   node scripts/dev.mjs api           http://localhost:5000
//   node scripts/dev.mjs admin         http://localhost:5174
//   node scripts/dev.mjs restaurant    http://localhost:5175
//   node scripts/dev.mjs shop          http://localhost:5176, the customer website
//   node scripts/dev.mjs customer      customer app for the Android emulator
//   node scripts/dev.mjs rider         rider app for the Android emulator
//
// Mobile options:
//   --device            use this computer's LAN address (physical phone on the same Wi-Fi)
//   --installed         open in the installed test app instead of Expo Go (needed for notifications)
//   --ip 192.168.1.20   same, with an explicit address
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [name, ...options] = process.argv.slice(2);
const target = { backend: 'api', client: 'customer' }[name] ?? name; // the names used before

const ADMIN_PORT = 5174;
const RESTAURANT_PORT = 5175;
const SHOP_PORT = 5176;
// The backend only accepts browser requests from these addresses (takes priority over its .env)
const ALLOWED_ORIGINS = [ADMIN_PORT, RESTAURANT_PORT, SHOP_PORT, 3000, 8081].map((port) => `http://localhost:${port}`).join(',');

const SERVERS = {
  api: ['apps/api', 'npm run dev', { ALLOWED_ORIGINS }],
  admin: ['apps/admin', `npm run dev -- --port ${ADMIN_PORT} --strictPort`],
  shop: ['apps/web', `npm run dev -- --port ${SHOP_PORT} --strictPort`],
  restaurant: ['apps/restaurant', `npm run dev -- --port ${RESTAURANT_PORT} --strictPort`],
};
const MOBILE = { customer: 8081, rider: 8082 };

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
  for (const server of Object.values(SERVERS)) start(...server);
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
  const env = { EXPO_PUBLIC_API_URL: apiUrl };
  // Expo can fail to detect the LAN address and put 127.0.0.1 in the QR code
  if (host !== '10.0.2.2') env.REACT_NATIVE_PACKAGER_HOSTNAME = host;
  else console.log('This is for the Android emulator. For a phone, add --device');
  start(`apps/${target}`, `npx expo start ${options.includes('--installed') ? '--dev-client' : '--go'} --port ${MOBILE[target]}`, env);
} else {
  console.error('Usage: node scripts/dev.mjs <web|api|shop|admin|restaurant|customer|rider> [--device | --ip <address>]');
  process.exit(1);
}
