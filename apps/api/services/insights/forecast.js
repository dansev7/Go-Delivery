// What the coming week will probably bring. The same weekday of the last eight weeks counts, recent weeks more.
// Simple on purpose: a restaurant can understand it, and with a few months of orders nothing fancier does better.
const WEEKS = 8;
const FADE = 0.85; // each week back counts 15% less

const mean = (values, weights) => {
  const total = weights.reduce((a, b) => a + b, 0);
  return total ? values.reduce((sum, v, i) => sum + v * weights[i], 0) / total : 0;
};

/**
 * `days` are the days before today, oldest first: [{ date: 'YYYY-MM-DD', orders }].
 * Returns null when there is too little to go by.
 */
const forecast = (days, from = new Date()) => {
  const first = days.findIndex((d) => d.orders > 0); // before the first order the restaurant was not there yet
  const past = first < 0 ? [] : days.slice(first).slice(-WEEKS * 7);
  if (past.length < 14 || past.filter((d) => d.orders > 0).length < 7) return null;
  const all = past.map((d) => d.orders);
  const usual = all.reduce((a, b) => a + b, 0) / all.length;

  const next = Array.from({ length: 7 }, (_, ahead) => {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + ahead, 12);
    const same = [];
    for (let back = past.length - 7 + ahead; back >= 0; back -= 7) same.push(all[back]); // past.at(-1) is yesterday
    const weights = same.map((_v, i) => FADE ** i);
    const middle = same.length ? mean(same, weights) : usual;
    const spread = Math.sqrt(same.length > 1 ? mean(same.map((v) => (v - middle) ** 2), weights) : usual); // orders arrive by chance
    const expected = Math.round(middle);
    return {
      date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
      expected, low: Math.max(0, Math.round(middle - Math.max(spread, Math.sqrt(middle)))), high: Math.round(middle + Math.max(spread, Math.sqrt(middle), 1)),
    };
  });

  // How far off this would have been: the last seven days, foretold from the days before them
  const before = past.slice(0, -7);
  let off = null;
  if (before.length >= 14) {
    const foretold = past.slice(-7).map((_, i) => {
      const same = [];
      for (let back = before.length - 7 + i; back >= 0; back -= 7) same.push(before[back].orders);
      return mean(same, same.map((_v, k) => FADE ** k));
    });
    const real = past.slice(-7).map((d) => d.orders);
    const sum = real.reduce((a, b) => a + b, 0);
    if (sum) off = Math.round((real.reduce((total, r, i) => total + Math.abs(r - foretold[i]), 0) / sum) * 100);
  }
  return { days: next, weeks: Math.floor(past.length / 7), off_by_percent: off };
};

module.exports = { forecast };
