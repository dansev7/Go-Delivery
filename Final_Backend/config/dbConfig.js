// Connection settings shared by the server and the setup scripts. Hosting
// providers usually give a single DATABASE_URL; locally the DB_* values are used.
require('./env');

const ssl = process.env.DB_SSL === 'true' ? { rejectUnauthorized: process.env.DB_SSL_ALLOW_SELF_SIGNED !== 'true' } : undefined;

const dbConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL, ssl }
  : {
      user: process.env.DB_USER || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      database: process.env.DB_NAME || 'Food_Delivery',
      password: process.env.DB_PASSWORD,
      port: process.env.DB_PORT || 5432,
      ssl,
    };

module.exports = dbConfig;
