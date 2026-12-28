// Logins. A token names the person and the password version it was made with, so
// changing the password ends every other login at once.
const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');

// People who can see everybody's data sign in again every day
const LASTS = { customer: '30d', rider: '30d' };

const signToken = (user, claims = {}) => jwt.sign(
  { userId: user.user_id, role: user.role, version: user.token_version, ...claims },
  jwtSecret(),
  { expiresIn: LASTS[user.role] || '24h' }
);

const readToken = (header) => jwt.verify(String(header).replace(/^Bearer /, ''), jwtSecret(), { algorithms: ['HS256'] });

/** Whose request this is, without asking the database. Null when the token is missing or false. */
const claimedUser = (req) => {
  try {
    return readToken(req.headers.authorization).userId;
  } catch {
    return null;
  }
};

module.exports = { signToken, readToken, claimedUser };
