// Uploaded images are stored as files and the database keeps their path, such as
// /uploads/<hash>.jpg. The apps send images as base64 inside the JSON request.
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const { query } = require('../config/db');
const { ValidationError } = require('./validation');

// Free hosting forgets its files on every restart. The database then keeps the images, and the files are only copies.
const inDatabase = process.env.IMAGE_STORE === 'database';

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'));
const MAX_BYTES = Number(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024;
const STORED_PATH = /^\/uploads\/[0-9a-f]{64}\.(jpg|png|gif|webp)$/;

// Look at the content, never at the name or type the client claims
const imageType = (data) => {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (/^GIF8[79]a/.test(data.subarray(0, 6).toString('latin1'))) return 'gif';
  if (data.subarray(0, 4).toString('latin1') === 'RIFF' && data.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
};

const writeImage = async (data) => {
  const type = imageType(data);
  if (!type) return null;
  const name = `${crypto.createHash('sha256').update(data).digest('hex')}.${type}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), data);
  if (inDatabase) await query('INSERT INTO StoredImages (name, data) VALUES ($1, $2) ON CONFLICT DO NOTHING', [name, data]);
  return `/uploads/${name}`;
};

// Route middleware in front of the files: brings back a file that this server does not have
const restoreImage = async (req, res, next) => {
  const name = req.path.slice(1);
  if (!inDatabase || !STORED_PATH.test(`/uploads/${name}`)) return next();
  try {
    const file = path.join(UPLOAD_DIR, name);
    if (!(await fs.stat(file).catch(() => null))) {
      const { rows } = await query('SELECT data FROM StoredImages WHERE name = $1', [name]);
      if (rows[0]) {
        await fs.mkdir(UPLOAD_DIR, { recursive: true });
        // Complete before it gets its name, because others may ask for it meanwhile
        const draft = `${file}.${crypto.randomUUID()}`;
        await fs.writeFile(draft, rows[0].data);
        await fs.rename(draft, file);
      }
    }
  } catch (error) {
    console.error('Restoring an image:', error.message);
  }
  next();
};

// Turns what a client sent into the path to store. An already stored path is
// kept, and nothing (or an old placeholder such as "pizza.jpg") becomes null.
const saveImage = async (value, field = 'image') => {
  if (typeof value !== 'string' || value.length < 100) return STORED_PATH.test(value) ? value : null;
  const data = Buffer.from(value.replace(/^data:[^,]*,/, ''), 'base64');
  if (data.length > MAX_BYTES) {
    throw new ValidationError(`The ${field} is too large (at most ${Math.round(MAX_BYTES / 1024 / 1024)} MB)`, field);
  }
  const stored = await writeImage(data);
  if (!stored) throw new ValidationError(`The ${field} must be a JPG, PNG, GIF or WebP file`, field);
  return stored;
};

// Route middleware: replaces the given body fields by the path of the stored file
const storeImages = (...fields) => async (req, res, next) => {
  try {
    for (const field of fields) {
      if (req.body[field] !== undefined) req.body[field] = await saveImage(req.body[field], field);
    }
    next();
  } catch (error) {
    if (!(error instanceof ValidationError)) return next(error);
    res.status(400).json({ message: error.message });
  }
};

// Databases from before images were files hold base64 text. Safe to run again.
const IMAGE_COLUMNS = [
  ['Users', 'user_id', 'profile_picture'],
  ['Categories', 'category_id', 'image'],
  ['Restaurants', 'restaurant_id', 'image'],
  ['Restaurants', 'restaurant_id', 'logo'],
  ['MenuItems', 'menu_item_id', 'image'],
];
const moveImagesToFiles = async (client) => {
  let moved = 0;
  for (const [table, id, column] of IMAGE_COLUMNS) {
    const { rows } = await client.query(
      `SELECT ${id} AS id FROM ${table} WHERE LENGTH(${column}) >= 100 AND ${column} NOT LIKE '/uploads/%'`
    );
    for (const row of rows) {
      const { rows: [{ value }] } = await client.query(`SELECT ${column} AS value FROM ${table} WHERE ${id} = $1`, [row.id]);
      const stored = await writeImage(Buffer.from(value.replace(/^data:[^,]*,/, ''), 'base64'));
      if (!stored) {
        console.warn(`${table} ${row.id}: ${column} is not a supported image and was left as it is`);
        continue;
      }
      await client.query(`UPDATE ${table} SET ${column} = $1 WHERE ${id} = $2`, [stored, row.id]);
      moved += 1;
    }
  }
  return moved;
};

module.exports = { UPLOAD_DIR, restoreImage, saveImage, storeImages, moveImagesToFiles };
