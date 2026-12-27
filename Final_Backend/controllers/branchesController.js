const { query } = require('../config/db');

// Places a rider can pick food up from. Only those with a known position.
const getBranches = async (req, res) => {
  try {
    const { rows } = await query(`
      SELECT restaurant_id, name AS title, location, latitude, longitude
      FROM Restaurants WHERE deleted_at IS NULL AND latitude IS NOT NULL AND longitude IS NOT NULL
      UNION ALL
      SELECT b.restaurant_id, r.name || ', ' || b.name, b.location, b.latitude, b.longitude
      FROM Branches b JOIN Restaurants r USING (restaurant_id)
      WHERE r.deleted_at IS NULL AND b.latitude IS NOT NULL AND b.longitude IS NOT NULL`);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching branches:', error.message);
    res.status(500).json({ message: 'Error fetching restaurants for the map' });
  }
};

module.exports = { getBranches };
