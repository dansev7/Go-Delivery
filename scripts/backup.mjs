// Saves a whole database, orders and customers included, into one file on this computer.
//
//   node scripts/backup.mjs                    the database in Final_Backend/.env
//   node scripts/backup.mjs --hosted           the hosted one; asks for its address
//
// The file holds personal data: keep it private. It lands in backups/, which git ignores.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let database;
if (process.argv.includes('--hosted')) {
  const ask = readline.createInterface({ input: process.stdin, output: process.stdout });
  database = (await ask.question('Database address (postgresql://...): ')).trim();
  ask.close();
} else {
  const config = createRequire(import.meta.url)('../Final_Backend/config/dbConfig.js');
  database = config.connectionString || `postgresql://${encodeURIComponent(config.user)}:${encodeURIComponent(config.password ?? '')}@${config.host}:${config.port}/${encodeURIComponent(config.database)}`;
}

// The address goes into the environment, not on the command line, where other programs could read the password
const { username, password, hostname, port, pathname, searchParams } = new URL(database);
const env = {
  ...process.env, PGHOST: hostname, PGPORT: port || '5432', PGUSER: decodeURIComponent(username), PGPASSWORD: decodeURIComponent(password),
  PGDATABASE: decodeURIComponent(pathname.slice(1)), ...(searchParams.get('sslmode') && { PGSSLMODE: searchParams.get('sslmode') }),
};
fs.mkdirSync(path.join(root, 'backups'), { recursive: true });
const file = path.join(root, 'backups', `go-delivery-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.dump`);
const run = (program, args) => spawnSync(program, args, { env, encoding: 'utf8' });

const dump = run('pg_dump', ['--format=custom', '--no-owner', '--no-privileges', `--file=${file}`]);
if (dump.error || dump.status) {
  fs.rmSync(file, { force: true });
  console.error(dump.error?.code === 'ENOENT'
    ? 'pg_dump was not found. It comes with PostgreSQL: add its bin folder (on Windows usually C:\\Program Files\\PostgreSQL\\<version>\\bin) to PATH.'
    : `The backup failed:\n${dump.stderr}`);
  process.exit(1);
}
// A file that cannot be read back is no backup
const list = run('pg_restore', ['--list', file]);
if (list.status || !/TABLE DATA public orders/i.test(list.stdout)) {
  console.error('The file was written but does not look complete. Do not rely on it.');
  process.exit(1);
}
fs.chmodSync(file, 0o600);
console.log(`Saved ${path.relative(process.cwd(), file)} (${(fs.statSync(file).size / 1024 / 1024).toFixed(1)} MB)`);
