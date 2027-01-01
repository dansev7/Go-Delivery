// Type checks and lint of every app, side by side. Usage: npm run check
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JOBS = [['admin', 'typecheck'], ['admin', 'lint'], ['restaurant', 'typecheck'], ['restaurant', 'lint'], ['web', 'typecheck'], ['web', 'lint'], ['customer', 'typecheck'], ['rider', 'typecheck']];

const run = ([app, task]) => new Promise((resolve) => {
  let output = '';
  const child = spawn(`npm run -s ${task}`, { cwd: path.join(root, 'apps', app), shell: true });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { output += chunk; });
  child.on('exit', (code) => {
    console.log(`${code ? 'FAIL' : 'ok  '}  ${app} ${task}${code ? `\n${output}` : ''}`);
    resolve(code);
  });
});
const codes = await Promise.all(JOBS.map(run));
process.exit(codes.some(Boolean) ? 1 : 0);
