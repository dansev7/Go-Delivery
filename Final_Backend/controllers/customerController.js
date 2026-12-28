// What belongs to the signed-in customer alone: addresses and favourite restaurants
const customers = require('../queries/customerQueries');
const { validPosition } = require('../utils/position');

const text = (value, max) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null);
const readAddress = (body) => {
  const located = validPosition(body.latitude, body.longitude);
  return {
    label: text(body.label, 40) ?? 'Address', address: text(body.address, 500), note: text(body.note, 300),
    latitude: located ? body.latitude : null, longitude: located ? body.longitude : null,
  };
};

const handle = (work) => async (req, res) => {
  try {
    await work(req, res, req.user.userId);
  } catch (error) {
    console.error(`${req.method} ${req.baseUrl}${req.route.path}:`, error.message);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

const saveAddress = handle(async (req, res, userId) => {
  const address = readAddress(req.body);
  if (!address.address) return res.status(400).json({ message: 'Please enter the address' });
  const { id } = req.params;
  const saved = id ? await customers.updateAddress(userId, id, address) : await customers.addAddress(userId, address);
  if (saved) return res.status(id ? 200 : 201).json(saved);
  res.status(id ? 404 : 409).json({ message: id ? 'Address not found' : 'You have many addresses. Please delete one first.' });
});

module.exports = {
  listAddresses: handle(async (req, res, userId) => res.json(await customers.listAddresses(userId))),
  saveAddress,
  deleteAddress: handle(async (req, res, userId) => {
    if (await customers.deleteAddress(userId, req.params.id)) return res.status(204).end();
    res.status(404).json({ message: 'Address not found' });
  }),
  listFavorites: handle(async (req, res, userId) => res.json(await customers.listFavorites(userId))),
  addFavorite: handle(async (req, res, userId) => { await customers.addFavorite(userId, req.params.id); res.status(204).end(); }),
  removeFavorite: handle(async (req, res, userId) => { await customers.removeFavorite(userId, req.params.id); res.status(204).end(); }),
};
