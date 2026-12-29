const { query } = require('../config/db');
const { getCashHeld } = require('../queries/riderQueries');

// What a rider earned: totals, and each of the last 7 days (days without deliveries included)
async function getRiderEarnings(req, res) {
  const { riderId } = req.params;
  try {
    const { rows: [totals] } = await query(
      `SELECT
         COALESCE(SUM(delivery_fee) FILTER (WHERE day = CURRENT_DATE), 0) AS today_earnings,
         COALESCE(SUM(delivery_fee) FILTER (WHERE day >= DATE_TRUNC('week', CURRENT_DATE)), 0) AS week_earnings,
         COALESCE(SUM(delivery_fee) FILTER (WHERE day >= DATE_TRUNC('month', CURRENT_DATE)), 0) AS month_earnings,
         COALESCE(SUM(delivery_fee), 0) AS all_time_earnings,
         COUNT(*) FILTER (WHERE day = CURRENT_DATE)::int AS today_deliveries,
         COUNT(*)::int AS all_time_deliveries
       FROM (SELECT delivery_fee, COALESCE(delivery_time, updated_at)::date AS day
             FROM Orders WHERE rider_id = $1 AND order_status = 'delivered') delivered`,
      [riderId]
    );
    const { rows: days } = await query(
      `SELECT TO_CHAR(series.day, 'YYYY-MM-DD') AS date, COUNT(o.order_id)::int AS deliveries,
         COALESCE(SUM(o.delivery_fee), 0) AS earnings
       FROM GENERATE_SERIES(CURRENT_DATE - 6, CURRENT_DATE, '1 day') AS series(day)
       LEFT JOIN Orders o ON o.rider_id = $1 AND o.order_status = 'delivered'
         AND COALESCE(o.delivery_time, o.updated_at)::date = series.day::date
       GROUP BY series.day ORDER BY series.day`,
      [riderId]
    );
    res.json({ ...totals, cash_held: await getCashHeld(riderId), days });
  } catch (error) {
    console.error('Error fetching rider earnings:', error.message);
    res.status(500).json({ message: 'Error fetching earnings' });
  }
}

module.exports = { getRiderEarnings };
