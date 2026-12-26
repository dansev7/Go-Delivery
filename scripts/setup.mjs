// One-time local setup: installs every app's dependencies, prepares the
// database and creates the test accounts. Safe to run again.
// Usage: node scripts/setup.mjs
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APPS = ['Final_Backend', 'Admin Panel/admin_panel', 'Restaurant Panel/restaurant_panel', 'client', 'rider'];

function npm(dir, args) {
  console.log(`\n> ${dir}: npm ${args}`);
  const { status } = spawnSync(`npm ${args}`, { cwd: path.join(root, dir), stdio: 'inherit', shell: true });
  if (status !== 0) {
    console.error(`\nSetup stopped: "npm ${args}" failed in ${dir}`);
    process.exit(1);
  }
}

if (Number(process.versions.node.split('.')[0]) < 18) {
  console.error(`Node.js 18 or newer is required (found ${process.version})`);
  process.exit(1);
}
for (const app of APPS) npm(app, 'ci --no-audit --no-fund');
npm('Final_Backend', 'run setup-db');
npm('Final_Backend', 'run seed');
console.log('\nSetup complete. Next: node scripts/dev.mjs web');
