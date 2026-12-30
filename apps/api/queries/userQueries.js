// queries/userQueries.js
const { query } = require('../config/db');

const createUser = async (name, email, password, role, phone_number, address, profile_picture) => {
  const result = await query(
    'INSERT INTO Users (name, email, password, role, phone_number, address, profile_picture) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
    [name, email, password, role, phone_number, address, profile_picture]
  );
  return result.rows[0];
};

const getUserByEmail = async (email) => {
  const result = await query('SELECT * FROM Users WHERE LOWER(email) = $1', [email.trim().toLowerCase()]);
  return result.rows[0];
};

const getUserById = async (user_id) => {
  const result = await query('SELECT * FROM Users WHERE user_id = $1', [user_id]);
  return result.rows[0];
};

// New function to get all users
const getAllUsers = async () => {
  const result = await query('SELECT * FROM Users');
  return result.rows;
};

// A rider who still has food or cash cannot just disappear. Returns the reason, or nothing.
const whyKeepRider = async (user_id) => {
  const { rows: [r] } = await query(
    `SELECT COUNT(*) FILTER (WHERE order_status IN ('confirmed', 'preparing', 'ready', 'on_the_way'))::int AS live,
       COALESCE(SUM(total_price) FILTER (WHERE order_status = 'delivered' AND payment_method = 'cash' AND cash_received_at IS NULL), 0) AS cash
     FROM Orders WHERE rider_id = $1`,
    [user_id]
  );
  if (r.live) return 'This rider still has a delivery. Finish or give it to someone else first.';
  if (Number(r.cash) > 0) return `This rider still holds ${Number(r.cash)} Br in cash. Record it under Money first.`;
};

// Delete an account. When orders refer to it, the person's details are erased and
// the empty account stays, so the orders keep making sense.
const deleteUser = async (user_id) => {
  const { rows: [{ keep }] } = await query(
    `SELECT EXISTS (SELECT 1 FROM Orders WHERE customer_id = $1 OR rider_id = $1)
         OR EXISTS (SELECT 1 FROM Restaurants r JOIN Orders o USING (restaurant_id) WHERE r.manager_id = $1) AS keep`,
    [user_id]
  );
  await query('DELETE FROM Applications WHERE user_id = $1 OR LOWER(email) = (SELECT LOWER(email) FROM Users WHERE user_id = $1)', [user_id]);
  if (!keep) {
    const result = await query('DELETE FROM Users WHERE user_id = $1 RETURNING *', [user_id]);
    return result.rows[0];
  }
  await query('UPDATE Restaurants SET deleted_at = CURRENT_TIMESTAMP WHERE manager_id = $1 AND deleted_at IS NULL', [user_id]);
  for (const table of ['PushTokens', 'CustomerAddresses', 'Favorites']) await query(`DELETE FROM ${table} WHERE user_id = $1`, [user_id]);
  await query("UPDATE Riders SET status = 'offline', location = NULL, latitude = NULL, longitude = NULL WHERE rider_id = $1", [user_id]);
  await query("UPDATE Complaints SET message = 'Removed with the account' WHERE customer_id = $1", [user_id]);
  await query('UPDATE Orders SET note = NULL, latitude = NULL, longitude = NULL WHERE customer_id = $1', [user_id]);
  const result = await query(
    `UPDATE Users SET status = 'deleted', name = 'Deleted user', email = 'deleted-' || user_id || '@deleted.invalid',
       password = '!', phone_number = NULL, address = NULL, profile_picture = NULL
     WHERE user_id = $1 RETURNING *`,
    [user_id]
  );
  return result.rows[0];
};

// Update User
const updateUser = async (user_id, name, email, password, role, phone_number, address, profile_picture) => {
  const result = await query(
    `UPDATE Users 
     SET name = COALESCE($2, name), 
         email = COALESCE($3, email), 
         password = COALESCE($4, password), 
         role = COALESCE($5, role), 
         phone_number = COALESCE($6, phone_number), 
         address = COALESCE($7, address), 
         profile_picture = COALESCE($8, profile_picture) 
     WHERE user_id = $1 
     RETURNING *`,
    [user_id, name, email, password, role, phone_number, address, profile_picture]
  );
  return result.rows[0];
};

const updatePassword = async (user_id, hashedPassword) => {
  const result = await query(
    `UPDATE Users 
     SET password = $2 
     WHERE user_id = $1 
     RETURNING *`,
    [user_id, hashedPassword]
  );
  return result.rows[0];
};
module.exports = {
  whyKeepRider,
  createUser,
  getUserByEmail,
  getUserById,
  getAllUsers, // Export the new function
  deleteUser,  // Export the new function
  updateUser,
  updatePassword
};