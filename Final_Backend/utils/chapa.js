// The connection to Chapa, used for payments and refunds
const axios = require('axios');

// CHAPA_URL may be the API base (as billingController expects) or the full endpoint
const baseURL = (process.env.CHAPA_URL || 'https://api.chapa.co/v1').replace(/\/(transaction\/initialize\/?)?$/, '');

module.exports = axios.create({ baseURL, timeout: 20000, headers: { Authorization: `Bearer ${process.env.CHAPA_AUTH}` } });
