// Loads .env and refuses to run with a missing or publicly known JWT secret.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ENV_FILE = path.join(__dirname, '..', '.env');
const EXAMPLE_FILE = path.join(__dirname, '..', '.env.example');

// Built into Node. Values that are already set win over the file.
const load = () => { if (fs.existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE); };
load();

// The server and the database must agree on what "today" is, wherever they run
process.env.APP_TIMEZONE ||= 'Africa/Addis_Ababa';
process.env.TZ = process.env.APP_TIMEZONE;

// SHA-256 of the secret that was once committed to this public repository.
// Anyone can use it to sign in as any user, so it must never be accepted again.
const LEAKED_SECRET = 'c8b3f5cc8d4cb91ba59c0985e7950581776c4c7f8de2c855846b6a3b40dc144a';

const isSafeSecret = (secret) =>
  Boolean(secret) && secret.length >= 32 &&
  crypto.createHash('sha256').update(secret).digest('hex') !== LEAKED_SECRET;

const jwtSecret = () => {
  if (!isSafeSecret(process.env.JWT_SECRET)) {
    throw new Error('JWT_SECRET is missing or unsafe. Run "npm run setup-db" in apps/api to generate one.');
  }
  return process.env.JWT_SECRET;
};

// Several processes may start at once (the tests do), so .env is never half-written
const writeEnvFile = (content) => {
  const draft = `${ENV_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(draft, content, { mode: 0o600 });
  fs.renameSync(draft, ENV_FILE);
};

// Creates .env when it is missing and replaces an unsafe JWT secret in it.
const ensureEnvFile = () => {
  if (process.env.DATABASE_URL && !fs.existsSync(ENV_FILE)) return; // hosted: the provider holds the settings
  if (!fs.existsSync(ENV_FILE)) {
    writeEnvFile(fs.readFileSync(EXAMPLE_FILE, 'utf8'));
    console.log('Created apps/api/.env from .env.example');
  }
  load();
  if (!isSafeSecret(process.env.JWT_SECRET)) {
    process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
    const line = `JWT_SECRET=${process.env.JWT_SECRET}`;
    const content = fs.readFileSync(ENV_FILE, 'utf8');
    writeEnvFile(/^JWT_SECRET=.*$/m.test(content)
      ? content.replace(/^JWT_SECRET=.*$/m, line)
      : `${content.trimEnd()}\n${line}\n`);
    console.log('Generated a new JWT_SECRET in apps/api/.env (everyone has to sign in again)');
  }
};

module.exports = { jwtSecret, ensureEnvFile };
