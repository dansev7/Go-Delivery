// Sizes, extras and other choices of a dish. The restaurant defines groups of choices;
// an order names the ids of the choices, and the names and prices always come from the menu.
const crypto = require('crypto');

const text = (value, max) => (typeof value === 'string' && value.trim() && value.trim().length <= max ? value.trim() : null);
const idOf = (value) => (typeof value === 'string' && /^[\w-]{1,40}$/.test(value) ? value : crypto.randomUUID().slice(0, 8));

/** Checks what a restaurant sent. Returns { options } or { error }. */
const readOptions = (value) => {
  if (!Array.isArray(value) || value.length > 10) return { error: 'A dish can have at most 10 groups of options' };
  const ids = new Set();
  const once = (raw) => { let id = idOf(raw); while (ids.has(id)) id = idOf(); ids.add(id); return id; };
  const options = [];
  for (const group of value) {
    const name = text(group?.name, 60);
    if (!name) return { error: 'Every group of options needs a name' };
    if (!Array.isArray(group.choices) || !group.choices.length || group.choices.length > 30) return { error: `"${name}" needs 1 to 30 choices` };
    const choices = [];
    for (const choice of group.choices) {
      const choiceName = text(choice?.name, 60);
      const price = Number(choice?.price ?? 0);
      if (!choiceName) return { error: `Every choice in "${name}" needs a name` };
      if (!Number.isFinite(price) || price < 0 || price > 100000) return { error: `The price of "${choiceName}" is not valid` };
      choices.push({ id: once(choice.id), name: choiceName, price: Math.round(price * 100) / 100, available: choice.available !== false });
    }
    const max = Number(group.max ?? 1);
    if (!Number.isInteger(max) || max < 1 || max > choices.length) return { error: `How many choices of "${name}" are allowed is not valid` };
    options.push({ id: once(group.id), name, required: group.required === true, max, choices });
  }
  return { options };
};

/** Finds the chosen ids on the menu. Returns { chosen, cents } or { error }. */
const pickChoices = (dish, ids) => {
  const wanted = new Set(ids);
  const chosen = [];
  let cents = 0;
  for (const group of dish.options ?? []) {
    const picked = group.choices.filter((c) => wanted.delete(c.id));
    if (picked.some((c) => !c.available)) return { error: `${picked.find((c) => !c.available).name} is sold out` };
    if (picked.length > group.max) return { error: `Choose at most ${group.max} of "${group.name}" for ${dish.name}` };
    if (group.required && !picked.length) return { error: `Choose "${group.name}" for ${dish.name}` };
    for (const c of picked) {
      chosen.push({ group: group.name, name: c.name, price: c.price });
      cents += Math.round(c.price * 100);
    }
  }
  return wanted.size ? { error: `The options of ${dish.name} have changed. Please choose again.` } : { chosen, cents };
};

module.exports = { readOptions, pickChoices };
