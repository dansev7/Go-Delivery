// Creates and migrates the local database described by Final_Backend/.env.
// Usage: npm run setup-db   (safe to run again: completed steps are skipped)
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const { ensureEnvFile } = require('./config/env');
ensureEnvFile();
const MigrationRunner = require('./migrate');

const DB_NAME = process.env.DB_NAME || 'Food_Delivery';
const connection = {
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
};

async function withClient(database, fn) {
  const client = new Client({ ...connection, database });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function main() {
  await withClient('postgres', async (client) => {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [DB_NAME]);
    if (rowCount === 0) {
      await client.query(`CREATE DATABASE "${DB_NAME.replace(/"/g, '""')}"`);
      console.log(`Created database ${DB_NAME}`);
    }
  });

  const state = await withClient(DB_NAME, async (client) => {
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
    await runner.runMigration('004_default_tenant_on_insert.sql'); // re-runnable
    await runner.runMigration('005_order_payment_reference.sql'); // re-runnable
    await runner.runMigration('006_rider_records_and_placeholder_admin.sql'); // re-runnable
  } finally {
    await runner.close();
  }
  console.log(`\nDatabase ${DB_NAME} is ready`);
}

main().catch((error) => {
  console.error(`\nDatabase setup failed: ${error.message || error.code}`);
  if (error.code === 'ECONNREFUSED') console.error('PostgreSQL is not running, or DB_HOST/DB_PORT in Final_Backend/.env is wrong.');
  if (error.code === '28P01' || !process.env.DB_PASSWORD) console.error('Wrong or missing password: set DB_PASSWORD in Final_Backend/.env to your own PostgreSQL password.');
  process.exit(1);
});
