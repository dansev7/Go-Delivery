/** Wraps a request handler: an unexpected error is logged and answered with a sentence, never with its details */
const handle = (work) => async (req, res) => {
  try {
    await work(req, res);
  } catch (error) {
    console.error(`${req.method} ${req.baseUrl}${req.route.path}:`, error.message);
    if (!res.headersSent) res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

module.exports = { handle };
