const compression = require('compression');
const cors = require('cors');
const express = require('express');
const { jwtSecret } = require('./config/env');
jwtSecret(); // refuse to start with a missing or leaked secret

const { pool, query } = require('./config/db');
const errorHandler = require('./middlewares/errorHandler');
const { securityHeaders, limitRequests, readBody } = require('./middlewares/protection');
const { tenantContext } = require('./middlewares/tenantMiddleware');
const { hangUp } = require('./services/live');
const { followRefunds } = require('./services/refunds');
const { followPayments, cancelUnpaid } = require('./services/payments');
const { UPLOAD_DIR, restoreImage } = require('./utils/images');

const app = express();
app.disable('x-powered-by');
// Set TRUST_PROXY=1 behind a hosting provider's proxy, so rate limits see the real client address
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));
// Handlers reply with { message, error }: never send the internals of an Error to clients
app.set('json replacer', function (key, value) {
  return this[key] instanceof Error ? undefined : value;
});

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['http://localhost:3000', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:5176', 'http://localhost:8081'];

app.use(securityHeaders);
app.use(cors({ origin: allowedOrigins, credentials: true }));

// Uploaded images. The name is a hash of the content, so a file never changes.
app.use('/uploads', restoreImage, express.static(UPLOAD_DIR, {
  immutable: true,
  maxAge: '1y',
  setHeaders: (res) => res.set('Cross-Origin-Resource-Policy', 'cross-origin'),
}));

// For the hosting provider: "is this server able to work?"
app.get('/health', async (req, res) => {
  try {
    await query('SELECT 1');
    res.json({ status: 'OK' });
  } catch (error) {
    console.error('Health check:', error.message);
    res.status(503).json({ status: 'The database cannot be reached' });
  }
});

// Behind a hosting provider, the first visit shows in the log whether TRUST_PROXY is right
if (process.env.TRUST_PROXY) {
  let told = false;
  app.use((req, res, next) => {
    if (!told && req.headers['x-forwarded-for']) {
      told = true;
      console.log(`First visitor counted as ${req.ip}, forwarded for ${req.headers['x-forwarded-for']}. The two should start with the same address; if not, change TRUST_PROXY.`);
    }
    next();
  });
}

// Live updates must arrive at once, not when a packet is full
app.use(compression({ filter: (req, res) => !req.path.startsWith('/api/live') && compression.filter(req, res) }));
app.use(limitRequests);
app.use(readBody);
app.use('/api', tenantContext);

// Multi-company accounts and their billing. No app uses this yet, so it is off by default.
if (process.env.ENABLE_SAAS === 'true') {
  app.use('/api/tenants', require('./routes/tenantRoutes'));
  app.use('/api/billing', require('./routes/billingRoutes'));
}

app.use('/api/public', require('./routes/publicRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/restaurants', require('./routes/restaurantRoutes'));
app.use('/api/menu-items', require('./routes/menuItemRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/live', require('./routes/liveRoutes'));
app.use('/api/assistant', require('./routes/assistantRoutes'));
app.use('/api/customers', require('./routes/customerRoutes'));
app.use('/api/order-items', require('./routes/orderItemRoutes'));
app.use('/api/riders', require('./routes/riderRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/chapa', require('./routes/chapaRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/earnings', require('./routes/earningRoutes'));
app.use('/api/branches', require('./routes/branchRoutes'));

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(errorHandler); // last

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, (error) => {
  if (error) {
    console.error(`Cannot start on port ${PORT}:`, error.message);
    process.exit(1);
  }
  // One after the other, so a payment that did arrive is seen before its order is cancelled
  const tidyUp = async () => {
    for (const task of [followPayments, cancelUnpaid, followRefunds]) await task().catch((error) => console.error('Following payments:', error.message));
  };
  setInterval(tidyUp, 5 * 60 * 1000).unref();
  console.log(`Go Delivery API on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`);
});

// Finish what is being answered before stopping, so a new version loses no orders
const stop = () => {
  hangUp();
  server.close(() => pool.end().finally(() => process.exit(0)));
  server.closeIdleConnections();
  setTimeout(() => process.exit(0), 10000).unref();
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
