// Asks the model within the limits. When it is off, over the limit or fails, the built-in answer is used,
// and `source` says which of the two it was: an app must never present one as the other.
const crypto = require('crypto');
const { query } = require('../../config/db');
const { converse, isReady } = require('./provider');
const { mayAsk, record } = require('./limits');

/** `builtIn` makes an answer without AI. `check` may return a repaired answer, or throw when it cannot be trusted. */
const ask = async (userId, question, { builtIn, check = (answer) => answer }) => {
  if (isReady() && await mayAsk(userId)) {
    try {
      const { data, usage } = await converse(question);
      await record(userId, usage);
      return { source: 'ai', ...await check(data) };
    } catch (error) {
      if (error.usage) await record(userId, error.usage);
      console.error('AI:', error.message);
    }
  }
  return { source: 'built-in', ...await builtIn() };
};

const KEEP_DAYS = 7;
/** The same question about the same facts is answered from memory. Built-in answers cost nothing and are not kept. */
const askOnce = async (userId, name, facts, question, options) => {
  const key = `${name}:${crypto.createHash('sha256').update(JSON.stringify(facts)).digest('hex').slice(0, 32)}`;
  const { rows: [kept] } = await query('SELECT answer FROM AiAnswers WHERE key = $1', [key]);
  if (kept) return kept.answer;
  const answer = await ask(userId, question, options);
  if (answer.source === 'ai') {
    await query('INSERT INTO AiAnswers (key, answer) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [key, JSON.stringify(answer)]);
    await query('DELETE FROM AiAnswers WHERE created_at < CURRENT_DATE - $1::int', [KEEP_DAYS]);
  }
  return answer;
};

module.exports = { ask, askOnce };
