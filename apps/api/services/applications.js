// New restaurants and riders apply; the office checks them and only then an account exists
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { query, pool } = require('../config/db');
const { validateEmail, VEHICLE_TYPES } = require('../utils/validation');

class ApplicationError extends Error {}
const words = (value, max) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null);

const apply = async (body) => {
  const a = { kind: body.kind, name: words(body.name, 100), phone: words(body.phone_number, 20), business: words(body.business, 100), location: words(body.location, 200), vehicle: body.vehicle, message: words(body.message, 1000) };
  if (!['restaurant', 'rider'].includes(a.kind)) throw new ApplicationError('Say whether you are a restaurant or a rider');
  let email;
  try { email = validateEmail(body.email); } catch { throw new ApplicationError('Please enter a valid email address'); }
  if (!a.name || a.name.length < 2) throw new ApplicationError('Please enter your name');
  if (!a.phone || a.phone.replace(/\D/g, '').length < 9) throw new ApplicationError('Please enter a phone number we can call');
  if (a.kind === 'restaurant' && (!a.business || !a.location)) throw new ApplicationError('Please enter the name and place of your restaurant');
  if (a.kind === 'rider' && !VEHICLE_TYPES.includes(a.vehicle)) throw new ApplicationError('Please choose what you ride');
  // Whoever applies twice, or already has an account, gets the same answer: it tells nobody who is registered
  await query(
    `INSERT INTO Applications (kind, name, email, phone_number, business, location, vehicle, message) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT DO NOTHING`,
    [a.kind, a.name, email, a.phone, a.kind === 'restaurant' ? a.business : null, a.location, a.kind === 'rider' ? a.vehicle : null, a.message]
  );
};

const list = async (status, before) => (await query(
  `SELECT a.*, EXISTS (SELECT 1 FROM Users u WHERE LOWER(u.email) = LOWER(a.email)) AS has_account FROM Applications a
   WHERE a.status = $1 AND ($2::int IS NULL OR a.application_id < $2) ORDER BY a.application_id DESC LIMIT 30`, [status, before])).rows;

/** A password that can be read out on the phone, without letters that sound or look alike */
const readable = () => {
  const pick = (from, n) => Array.from({ length: n }, () => from[crypto.randomInt(from.length)]).join('');
  return `${pick('ABCDEFGHKLMNPRSTUVWXYZ', 1)}${pick('abcdefghkmnprstuvwxyz', 5)}-${pick('23456789', 4)}`;
};

/** Makes the account. The password is returned once and kept nowhere. */
const approve = async (id, note, userId) => {
  const password = readable();
  const hash = await bcrypt.hash(password, 10);
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    const { rows: [a] } = await db.query("SELECT * FROM Applications WHERE application_id = $1 AND status = 'new' FOR UPDATE", [id]);
    if (!a) throw new ApplicationError('This application was already decided');
    const { rowCount: taken } = await db.query('SELECT 1 FROM Users WHERE LOWER(email) = LOWER($1)', [a.email]);
    if (taken) throw new ApplicationError('There is already an account with this email. Ask for another one, or decline.');
    const { rows: [user] } = await db.query(
      'INSERT INTO Users (name, email, password, role, phone_number) VALUES ($1, $2, $3, $4, $5) RETURNING user_id',
      [a.name, a.email, hash, a.kind === 'rider' ? 'rider' : 'restaurant_manager', a.phone_number]
    );
    if (a.kind === 'rider') await db.query("INSERT INTO Riders (rider_id, vehicle_type, status) VALUES ($1, $2, 'offline')", [user.user_id, a.vehicle]);
    await db.query("UPDATE Applications SET status = 'approved', note = $2, decided_by = $3, decided_at = CURRENT_TIMESTAMP, user_id = $4 WHERE application_id = $1", [id, note, userId, user.user_id]);
    await db.query('COMMIT');
    return { email: a.email, password };
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
};

const decline = async (id, note, userId) => {
  const { rowCount } = await query("UPDATE Applications SET status = 'declined', note = $2, decided_by = $3, decided_at = CURRENT_TIMESTAMP WHERE application_id = $1 AND status = 'new'", [id, note, userId]);
  if (!rowCount) throw new ApplicationError('This application was already decided');
};
const countNew = async () => (await query("SELECT COUNT(*)::int AS n FROM Applications WHERE status = 'new'")).rows[0].n;

module.exports = { ApplicationError, apply, list, approve, decline, countNew, words };
