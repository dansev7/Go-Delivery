const { query } = require('../config/db');

const COLUMNS = 'address_id, label, address, note, latitude, longitude';

// The one used last comes first
const listAddresses = async (userId) =>
  (await query(`SELECT ${COLUMNS} FROM CustomerAddresses WHERE user_id = $1 ORDER BY used_at DESC, address_id DESC`, [userId])).rows;

const MOST = 20;
const addAddress = async (userId, a) => (await query(
  `INSERT INTO CustomerAddresses (user_id, label, address, note, latitude, longitude)
   SELECT $1, $2, $3, $4, $5, $6 WHERE (SELECT COUNT(*) FROM CustomerAddresses WHERE user_id = $1) < ${MOST} RETURNING ${COLUMNS}`,
  [userId, a.label, a.address, a.note, a.latitude, a.longitude]
)).rows[0];

const updateAddress = async (userId, addressId, a) => (await query(
  `UPDATE CustomerAddresses SET label = $3, address = $4, note = $5, latitude = $6, longitude = $7
   WHERE user_id = $1 AND address_id = $2 RETURNING ${COLUMNS}`,
  [userId, addressId, a.label, a.address, a.note, a.latitude, a.longitude]
)).rows[0];

const useAddress = (userId, addressId) =>
  query('UPDATE CustomerAddresses SET used_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND address_id = $2', [userId, addressId]);
const deleteAddress = async (userId, addressId) =>
  (await query('DELETE FROM CustomerAddresses WHERE user_id = $1 AND address_id = $2', [userId, addressId])).rowCount > 0;

const listFavorites = async (userId) =>
  (await query('SELECT restaurant_id FROM Favorites WHERE user_id = $1 ORDER BY created_at DESC', [userId])).rows.map((r) => r.restaurant_id);
const addFavorite = (userId, restaurantId) => query(
  `INSERT INTO Favorites (user_id, restaurant_id) SELECT $1, restaurant_id FROM Restaurants WHERE restaurant_id = $2 AND deleted_at IS NULL
   ON CONFLICT DO NOTHING`,
  [userId, restaurantId]
);
const removeFavorite = (userId, restaurantId) => query('DELETE FROM Favorites WHERE user_id = $1 AND restaurant_id = $2', [userId, restaurantId]);

module.exports = { listAddresses, addAddress, updateAddress, useAddress, deleteAddress, listFavorites, addFavorite, removeFavorite };
