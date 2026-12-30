// Keeps the cost of AI within bounds: so many questions for one person, so many tokens for everybody, each day.
const { query } = require('../../config/db');

const PER_PERSON = () => Number(process.env.AI_DAILY_QUESTIONS) || 40;
const FOR_ALL = () => Number(process.env.AI_DAILY_TOKENS) || 3000000;

/** Counts one question. False when today's share is used up. */
const mayAsk = async (userId) => {
  const { rows: [{ used }] } = await query('SELECT COALESCE(SUM(input_tokens + output_tokens), 0)::bigint AS used FROM AiUsage WHERE day = CURRENT_DATE');
  if (Number(used) >= FOR_ALL()) return false;
  const { rowCount } = await query(
    `INSERT INTO AiUsage (user_id, requests) VALUES ($1, 1)
     ON CONFLICT (day, user_id) DO UPDATE SET requests = AiUsage.requests + 1 WHERE AiUsage.requests < $2`,
    [userId, PER_PERSON()]
  );
  return rowCount > 0;
};

const record = (userId, usage) => query(
  'UPDATE AiUsage SET input_tokens = input_tokens + $2, output_tokens = output_tokens + $3 WHERE day = CURRENT_DATE AND user_id = $1',
  [userId, usage.input, usage.output]
);

/** What the office sees */
const getUsage = async () => (await query(
  `SELECT COALESCE(SUM(requests) FILTER (WHERE day = CURRENT_DATE), 0)::int AS questions_today,
     COALESCE(SUM(input_tokens + output_tokens) FILTER (WHERE day = CURRENT_DATE), 0)::bigint::float8 AS tokens_today,
     COALESCE(SUM(input_tokens), 0)::float8 AS input_30_days, COALESCE(SUM(output_tokens), 0)::float8 AS output_30_days
   FROM AiUsage WHERE day > CURRENT_DATE - 30`
)).rows[0];

module.exports = { mayAsk, record, getUsage, FOR_ALL };
