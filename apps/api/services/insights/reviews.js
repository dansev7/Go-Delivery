// What guests write about, found by words. Every theme points to real sentences.
const THEMES = {
  Taste: /\b(taste|tasty|delicious|flavou?r|bland|yummy|salty|spicy|best|amazing|awful|disgusting)\b/i,
  Temperature: /\b(cold|hot|warm|lukewarm|fresh|soggy|stale)\b/i,
  Speed: /\b(late|fast|slow|quick|wait|waited|waiting|time|early|hours?|minutes)\b/i,
  Portion: /\b(portion|small|big|large|size|enough|little|filling|huge)\b/i,
  Price: /\b(price|expensive|cheap|worth|overpriced|value|cost)\b/i,
  Packaging: /\b(pack|packed|packaging|box|spill|spilled|leak|leaked|container|bag)\b/i,
  'Right order': /\b(wrong|missing|forgot|forgotten|incorrect|mistake|correct|complete)\b/i,
  Rider: /\b(rider|driver|delivery (?:man|guy|person)|polite|rude|friendly)\b/i,
};

/** Reviews: [{ rating, review_text }]. Good is 4 or 5 stars. */
const readThemes = (reviews) => {
  const written = reviews.filter((r) => r.review_text?.trim());
  return Object.entries(THEMES).map(([theme, words]) => {
    const about = written.filter((r) => words.test(r.review_text));
    const good = about.filter((r) => r.rating >= 4);
    const bad = about.filter((r) => r.rating <= 3);
    const quote = (list) => list[0]?.review_text.trim().slice(0, 160) ?? null;
    return { theme, good: good.length, bad: bad.length, good_quote: quote(good), bad_quote: quote(bad) };
  }).filter((t) => t.good + t.bad > 0).sort((a, b) => b.good + b.bad - a.good - a.bad);
};

module.exports = { readThemes };
