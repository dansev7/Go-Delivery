// Turns "spicy chicken under 300 birr, open now" into filters. No AI: instant, free, and the same every time.
const TASTES = {
  spicy: { says: /\b(spicy|hot and spicy|berbere|mitmita|awaze|chilli|chili)\b/, finds: ['spicy', 'chil', 'berbere', 'mitmita', 'awaze', 'pepper', 'jalape', 'hot sauce', 'doro wat', 'tibs'] },
  fasting: { says: /\b(fasting|tsom|vegan|plant[- ]based)\b|ጾም/, finds: ['fasting', 'vegan', 'shiro', 'beyaynet', 'misir', 'gomen', 'lentil', 'chickpea', 'falafel', 'hummus'], not: ['meat', 'beef', 'chicken', 'lamb', 'fish', 'tuna', 'cheese', 'egg', 'butter', 'milk', 'kitfo', 'tibs', 'doro', 'bacon', 'sausage', 'mayo', 'cream'] },
  vegetarian: { says: /\b(vegetarian|veggie|no meat|without meat|meatless)\b/, finds: [], not: ['meat', 'beef', 'chicken', 'lamb', 'fish', 'tuna', 'kitfo', 'tibs', 'doro', 'bacon', 'sausage', 'pepperoni', 'salami', 'burger patty', 'shrimp', 'turkey', 'ham '] },
  healthy: { says: /\b(healthy|light|low[- ]fat|fit|diet)\b/, finds: ['salad', 'vegetable', 'grilled', 'fresh', 'fruit', 'soup', 'lentil', 'avocado', 'bowl', 'steamed'], not: ['fried', 'fries', 'double', 'bacon', 'cream', 'cake'] },
  sweet: { says: /\b(sweet|dessert|something sweet)\b/, finds: ['cake', 'chocolate', 'ice cream', 'honey', 'dessert', 'tiramisu', 'cookie', 'pancake', 'baklava', 'sweet'] },
  breakfast: { says: /\b(breakfast|morning|brunch)\b/, finds: ['breakfast', 'egg', 'pancake', 'chechebsa', 'firfir', 'genfo', 'ful', 'omelet', 'toast', 'croissant'] },
  drink: { says: /\b(drink|drinks|thirsty|beverage)\b/, finds: ['juice', 'coffee', 'tea', 'macchiato', 'smoothie', 'water', 'soda', 'lemonade', 'drink'] },
  traditional: { says: /\b(traditional|ethiopian|habesha|local food|injera)\b/, finds: ['habesha', 'injera', 'wat', 'tibs', 'kitfo', 'shiro', 'beyaynet', 'firfir', 'chechebsa', 'traditional'] },
};
// Words that mean the same on a menu
const SAME = [['burger', 'hamburger'], ['pizza'], ['chicken', 'doro'], ['beef', 'steak'], ['fries', 'chips'], ['coffee', 'buna', 'macchiato'], ['soda', 'coke', 'cola'], ['fish', 'tuna', 'asa'], ['pasta', 'spaghetti', 'penne', 'macaroni'], ['sandwich', 'club', 'wrap']];
const EMPTY = new Set(`a an and any anything are around as at be best birr br buy by can could deliver delivery dinner dish dishes do eat etb find food foods for from get give good great have hungry i id im in is it like looking lunch me meal meals more my near nearby need now of offer on open or order please places recommend restaurant restaurants select show some something suggest tasty that the there these this to today tonight us want what whats where which with without would you your under below less than should would else maybe really very just so then am our we he she they one two hey hello hi thanks help tell find finding choose kind kinds sort type max maximum over above between cheap cheapest budget only up fast quick quickly soon close closest top rated highly popular location no not meat s`.split(' '));

const PRICE = '(\\d{1,3}(?:,\\d{3})+|\\d{1,6})';
const number = (text) => Number(text.replaceAll(',', ''));

/** What the words ask for */
const understand = (input) => {
  const text = String(input ?? '').toLowerCase().slice(0, 300).replace(/[’']/g, '');
  const find = (pattern) => new RegExp(pattern).exec(text);
  const wants = { max_price: null, min_price: null, tastes: [], words: [], open: /\b(open|now|right now|tonight)\b/.test(text), fast: /\b(fast|quick|quickly|soon|hurry|asap)\b/.test(text),
    rated: /\b(best|top|top rated|highly rated|good reviews)\b/.test(text), cheap: /\b(cheap|cheapest|budget|affordable)\b/.test(text), popular: /\b(popular|favou?rite of|trending|everyone)\b/.test(text), near: /\b(near|nearby|close|closest|around)\b/.test(text),
    foreign_money: /[$€£]\s*\d|\d\s*(dollars?|usd|euros?|eur|pounds?)\b/.test(text) };

  if (!wants.foreign_money) {
    const between = find(`between ${PRICE}(?: ?(?:birr|br|etb))? (?:and|to) ${PRICE}`);
    // "for 2" are people and "within 30 minutes" is time: without a word for money such a number needs to look like a price
    const NOT_MONEY = '(?! ?(?:people|persons?|friends|of us|minutes?|mins?|hours?|km|kilomet|pieces?|dish|portion|[ap]m\\b))';
    const most = find(`(?:under|below|less than|max(?:imum)?|up to|at most|budget(?: of| is)?) (?:br ?|etb ?)?${PRICE}\\b${NOT_MONEY}`)
      ?? find(`${PRICE} ?(?:birr|br|etb)\\b`) ?? find(`\\b(?:birr|br|etb) ?${PRICE}\\b`)
      ?? find(`(?:for|within|have|only) ([4-9]\\d|\\d{3,6})\\b${NOT_MONEY}`);
    const least = find(`(?:over|above|more than|at least) (?:br ?|etb ?)?${PRICE}`);
    if (between) [wants.min_price, wants.max_price] = [number(between[1]), number(between[2])].sort((a, b) => a - b);
    else {
      if (least) wants.min_price = number(least[1]);
      if (most && most[1] !== least?.[1]) wants.max_price = number(most[1]);
    }
  }
  let rest = text;
  for (const [name, taste] of Object.entries(TASTES)) {
    if (!taste.says.test(rest)) continue;
    wants.tastes.push(name);
    rest = rest.replace(new RegExp(taste.says, 'g'), ' ');
  }
  wants.words = [...new Set(rest.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 1 && !EMPTY.has(w) && !/^\d+$/.test(w)).map((w) => (w.length > 4 ? w.replace(/(?<!s)s$/, '') : w)))].slice(0, 6);
  return wants;
};

const alike = (word) => SAME.find((group) => group.includes(word)) ?? [word];

/** How many letters differ, given up after `most` */
const distance = (a, b, most) => {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
};
/** "margarita" finds "margherita": the nearest word that is on some menu */
const correct = (word, vocabulary) => {
  if (word.length < 4 || vocabulary.some((v) => v.includes(word))) return word;
  const most = word.length >= 7 ? 2 : 1;
  let best = { word, d: most + 1 };
  for (const v of vocabulary) { const d = distance(word, v, most); if (d < best.d) best = { word: v, d }; }
  return best.word;
};

module.exports = { understand, alike, correct, TASTES };
