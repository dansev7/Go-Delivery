// Slows down password guessing. Unless noted, only failed requests count.
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const limiter = (limit, keyGenerator, skipSuccessfulRequests = true) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  keyGenerator,
  skipSuccessfulRequests,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please try again in 15 minutes.',
    error: {
      code: 'TOO_MANY_ATTEMPTS',
      message: 'Too many attempts. Please try again in 15 minutes.',
      statusCode: 429
    }
  }
});

const byIp = (req) => ipKeyGenerator(req.ip);

// 10 wrong passwords per account, and 50 failures in total, from one address
const loginLimiter = [
  limiter(50, byIp),
  limiter(10, (req) => `${byIp(req)}|${String(req.body?.email).trim().toLowerCase()}`)
];
const passwordLimiter = limiter(10, byIp);
const registerLimiter = limiter(30, byIp);
// Always answers "success", so every request has to count
const resetRequestLimiter = limiter(10, byIp, false);

module.exports = { loginLimiter, passwordLimiter, registerLimiter, resetRequestLimiter };
