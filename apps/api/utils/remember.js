/**
 * Keeps the answer of slow work for `ms`. People who ask while it is being worked out share the same work.
 * Only for answers that are the same for everybody who may ask, and may be a little old.
 */
const remember = (work, ms) => {
  const kept = new Map();
  return (key = '') => {
    const known = kept.get(key);
    if (known && Date.now() - known.at < ms) return known.answer;
    const answer = work(key);
    kept.set(key, { at: Date.now(), answer });
    answer.catch(() => kept.delete(key)); // a failure is not remembered
    if (kept.size > 200) kept.delete(kept.keys().next().value);
    return answer;
  };
};

module.exports = { remember };
