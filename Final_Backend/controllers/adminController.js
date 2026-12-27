const { STATES, listOrders, getOverview } = require('../queries/adminQueries');

const PERIODS = [1, 7, 30, 90];

const overview = async (req, res) => {
  try {
    const days = Number(req.query.days ?? 7);
    if (!PERIODS.includes(days)) return res.status(400).json({ message: `days must be one of ${PERIODS.join(', ')}` });
    res.json(await getOverview(days));
  } catch (error) {
    console.error('admin overview:', error.message);
    res.status(500).json({ message: 'Error fetching the overview' });
  }
};

const orders = async (req, res) => {
  try {
    const { state = 'all', search = '' } = req.query;
    if (!Object.hasOwn(STATES, state) || typeof search !== 'string') return res.status(400).json({ message: 'Unknown filter' });
    res.json(await listOrders({ state, search: search.trim(), before: Number.parseInt(req.query.before, 10) || null }));
  } catch (error) {
    console.error('admin orders:', error.message);
    res.status(500).json({ message: 'Error fetching orders' });
  }
};

module.exports = { overview, orders };
