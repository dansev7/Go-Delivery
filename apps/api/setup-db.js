// Creates and migrates the local database described by apps/api/.env.
// Usage: npm run setup-db   (safe to run again: completed steps are skipped)
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { ensureEnvFile } = require('./config/env');
ensureEnvFile();
const MigrationRunner = require('./migrate');

const dbConfig = require('./config/dbConfig');
const { moveImagesToFiles } = require('./utils/images');

const RERUNNABLE = [
  '004_default_tenant_on_insert.sql', '005_order_payment_reference.sql', '006_rider_records_and_placeholder_admin.sql', '007_order_lifecycle_and_history.sql',
  '008_push_tokens.sql', '009_sessions_and_indexes.sql', '010_refunds.sql', '011_stored_images.sql', '012_professional_ordering.sql', '013_payment_attempts.sql', '014_ai_usage.sql',
  '015_help_and_applications.sql',
];

async function withClient(config, fn) {
  const client = new Client(config);
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function main() {
  // A hosted database (DATABASE_URL) already exists
  const DB_NAME = dbConfig.database;
  if (DB_NAME) await withClient({ ...dbConfig, database: 'postgres' }, async (client) => {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [DB_NAME]);
    if (rowCount === 0) {
      await client.query(`CREATE DATABASE "${DB_NAME.replace(/"/g, '""')}"`);
      console.log(`Created database ${DB_NAME}`);
    }
  });

  const state = await withClient(dbConfig, async (client) => {
    const { rows } = await client.query(`
      SELECT to_regclass('public.users') IS NOT NULL AS has_schema,
             to_regclass('public.tenants') IS NOT NULL AS has_001,
             EXISTS (SELECT 1 FROM information_schema.columns
                     WHERE table_schema = 'public' AND table_name = 'restaurants'
                       AND column_name = 'tenant_id') AS has_002`);
    if (!rows[0].has_schema) {
      await client.query('BEGIN');
      await client.query(fs.readFileSync(path.join(__dirname, 'database_schema.sql'), 'utf8'));
      await client.query('COMMIT');
      console.log('Applied database_schema.sql');
    }
    return rows[0];
  });

  const runner = new MigrationRunner();
  try {
    if (!state.has_001) await runner.runMigration('001_create_saas_multitenant_schema.sql');
    if (!state.has_002) await runner.runMigration('002_add_tenant_id_to_existing_tables.sql');
    // Every file from here on can run again without harm, but runs only when it is new or has changed. After
    // a changed file all later ones run too, because they build on it.
    let changed = false;
    for (const file of RERUNNABLE) {
      const mark = `${file} ${crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'migrations', file))).digest('hex').slice(0, 16)}`;
      const done = await withClient(dbConfig, async (client) => {
        await client.query('CREATE TABLE IF NOT EXISTS MigrationMarks (name TEXT PRIMARY KEY, done_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)');
        return (await client.query('SELECT 1 FROM MigrationMarks WHERE name = $1', [mark])).rowCount > 0;
      });
      if (done && !changed) continue;
      changed = true;
      await runner.runMigration(file);
      await withClient(dbConfig, (client) => client.query('INSERT INTO MigrationMarks (name) VALUES ($1) ON CONFLICT DO NOTHING', [mark]));
    }
  } finally {
    await runner.close();
  }
  const moved = await withClient(dbConfig, moveImagesToFiles);
  if (moved) console.log(`Moved ${moved} images out of the database into files`);
  console.log(`\nDatabase ${DB_NAME || ''} is ready`);
}

main().catch((error) => {
  console.error(`\nDatabase setup failed: ${error.message || error.code}`);
  if (error.code === 'ECONNREFUSED') console.error('PostgreSQL is not running, or DB_HOST/DB_PORT in apps/api/.env is wrong.');
  if (error.code === '28P01' || (!process.env.DATABASE_URL && !process.env.DB_PASSWORD)) console.error('Wrong or missing password: set DB_PASSWORD in apps/api/.env to your own PostgreSQL password.');
  process.exit(1);
});
