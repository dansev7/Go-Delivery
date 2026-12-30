// One-time local setup: installs every app's dependencies, prepares the
// database and creates the test accounts. Safe to run again.
// Usage: npm run setup
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APPS = ['apps/api', 'apps/admin', 'apps/restaurant', 'apps/web', 'apps/customer', 'apps/rider'];

function npm(dir, args) {
  console.log(`\n> ${dir}: npm ${args}`);
  const { status } = spawnSync(`npm ${args}`, { cwd: path.join(root, dir), stdio: 'inherit', shell: true });
  if (status !== 0) {
    console.error(`\nSetup stopped: "npm ${args}" failed in ${dir}`);
    process.exit(1);
  }
}

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`Node.js 22.13 or newer is required (found ${process.version}). Get the LTS version from https://nodejs.org`);
  process.exit(1);
}
// Before December 2026 the folders had other names. Git moved the code; what Git does not know is copied here.
// Copied, not moved: the old folder stays complete until you delete it.
const KEPT = [
  ['Final_Backend/.env', 'apps/api/.env'], ['Final_Backend/uploads', 'apps/api/uploads'],
  ['client/google-services.json', 'apps/customer/google-services.json'], ['rider/google-services.json', 'apps/rider/google-services.json'],
];
for (const [from, to] of KEPT) {
  if (!existsSync(path.join(root, from)) || existsSync(path.join(root, to))) continue;
  cpSync(path.join(root, from), path.join(root, to), { recursive: true });
  console.log(`Copied ${from} to ${to}`);
}

for (const app of APPS) npm(app, 'ci --no-audit --no-fund');
npm('apps/api', 'run setup-db');
npm('apps/api', 'run seed');
console.log('\nSetup complete. Next: npm run dev');
