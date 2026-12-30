// Short ways to describe JSON to the model. Strict shapes: every field is there, nothing else is.
const text = (description) => ({ type: 'string', description });
const maybe = (type, description) => ({ type: [type, 'null'], description });
const list = (items, description) => ({ type: 'array', items, description });
const oneOf = (values, description) => ({ type: 'string', enum: values, description });
const shape = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });

/** Conversations come from the app: keep only what a conversation needs, and not too much of it */
const readConversation = (value) => {
  if (!Array.isArray(value)) return null; // however long it is, only the end counts
  const messages = value.slice(-9).map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: typeof m?.text === 'string' ? m.text.trim().slice(0, 600) : '' })).filter((m) => m.content);
  while (messages[0]?.role === 'assistant') messages.shift();
  return messages.at(-1)?.role === 'user' ? messages : null;
};

module.exports = { text, maybe, list, oneOf, shape, readConversation };
