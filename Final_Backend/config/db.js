// db.js
const { Pool } = require('pg');
const dbConfig = require('./dbConfig');

// Fail with an error instead of waiting for ever when the database is busy or stuck
const pool = new Pool({
  ...dbConfig, max: Number(process.env.DB_POOL) || 20, connectionTimeoutMillis: 10000, statement_timeout: 20000,
});

// Function to execute queries
const query = (text, params) => pool.query(text, params);

pool.on('error', (err) => {
  console.error('Database connection error:', err);
});

module.exports = {
  query,
  pool
};
