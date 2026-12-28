// Limits that apply to every request, before anything else looks at it
const express = require('express');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { claimedUser } = require('../utils/session');

const securityHeaders = (req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  });
  // Only answers that came over https may ask for https from now on
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
  next();
};

// Signed-in people are counted one by one: in Ethiopia many phones share one address.
// An app that is open asks about 30 times a minute.
const perMinute = rateLimit({
  windowMs: 60 * 1000,
  limit: (req) => (req.claimedUser ? 300 : 600),
  keyGenerator: (req) => (req.claimedUser ? `user ${req.claimedUser}` : ipKeyGenerator(req.ip)),
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many requests. Please wait a minute and try again.' },
});
const limitRequests = [(req, res, next) => { req.claimedUser = claimedUser(req); next(); }, perMinute];

// Photos arrive inside the JSON, so signed-in people may send large requests, but only
// where there are photos. Everyone else gets as much room as a form needs.
const WITH_PHOTOS = /^\/api\/(users|categories|restaurants|menu-items)(\/|$)/;
const small = express.json({ limit: '100kb' });
const large = express.json({ limit: '20mb' });
const readBody = [
  (req, res, next) => (req.claimedUser && WITH_PHOTOS.test(req.path) ? large : small)(req, res, next),
  express.urlencoded({ limit: '100kb', extended: false }),
  (req, res, next) => { req.body ??= {}; next(); }, // Express 5 leaves it undefined when nothing was sent
];

module.exports = { securityHeaders, limitRequests, readBody };
