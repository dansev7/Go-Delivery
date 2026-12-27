// db.js
const { Pool } = require('pg');
const dbConfig = require('./dbConfig');

// Create a new pool instance with environment variables
const pool = new Pool(dbConfig);

// Function to execute queries
const query = (text, params) => pool.query(text, params);

// Test database connection
pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('Database connection error:', err);
});

module.exports = {
  query,
  pool
};
