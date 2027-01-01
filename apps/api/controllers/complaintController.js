const complaints = require('../queries/complaintQueries');
const { complaintSolved } = require('../services/push');
const { handle } = require('../utils/handle');

const TOPICS = ['late', 'missing', 'quality', 'rider', 'payment', 'other'];
const words = (value, max) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null);

module.exports = {
  create: handle(async (req, res) => {
    const { order_id, topic } = req.body;
    const message = words(req.body.message, 1000);
    if (!Number.isInteger(order_id) || !TOPICS.includes(topic)) return res.status(400).json({ message: 'Choose the order and what it is about' });
    if (!message || message.length < 5) return res.status(400).json({ message: 'Please write what happened' });
    const saved = await complaints.createComplaint(req.user.userId, order_id, topic, message);
    if (!saved) return res.status(409).json({ message: 'You already told us about this order, or it is too old. Please call us instead.' });
    res.status(201).json({ complaint_id: saved.complaint_id, status: saved.status });
  }),
  listOwn: handle(async (req, res) => res.json(await complaints.listOwn(req.user.userId))),
  list: handle(async (req, res) => {
    const status = req.query.status === 'solved' ? 'solved' : 'open';
    res.json(await complaints.listComplaints(status, Number.parseInt(req.query.before, 10) || null));
  }),
  solve: handle(async (req, res) => {
    const answer = words(req.body.answer, 1000);
    if (!answer) return res.status(400).json({ message: 'Write an answer. The customer reads it.' });
    const solved = await complaints.solveComplaint(req.params.id, answer, req.user.userId);
    if (!solved) return res.status(409).json({ message: 'This complaint is already solved' });
    complaintSolved(solved);
    res.json(solved);
  }),
};
