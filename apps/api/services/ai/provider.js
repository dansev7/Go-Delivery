// The only place that talks to a language model (Claude, through Anthropic's SDK). Everything else asks `converse`.
const Anthropic = require('@anthropic-ai/sdk');

/** The small model answers short questions about a menu well and costs a fraction. AI_MODEL changes it. */
const MODEL = () => process.env.AI_MODEL || 'claude-haiku-5-5';
const isReady = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** No answer could be had. `reason` is for the log, never for the person. */
class AiError extends Error {}

let client;
const getClient = () => {
  client ??= new Anthropic({ timeout: 25 * 1000, maxRetries: 1 });
  return client;
};

const explain = (error) => {
  if (error instanceof Anthropic.AuthenticationError) return 'the API key is not accepted';
  if (error instanceof Anthropic.RateLimitError) return 'too many requests or no credit left';
  if (error instanceof Anthropic.APIConnectionError) return 'no connection';
  if (error instanceof Anthropic.APIError) return `status ${error.status}: ${error.message}`;
  return error.message;
};

const ROUNDS = 4; // looks things up at most three times, then has to answer

/**
 * One question, answered as JSON of the shape `schema`.
 * `tools` is { name: { description, input, run } }. A tool only reads, and `run` decides itself whose data it may read:
 * nothing the model sends can widen that.
 */
const converse = async ({ system, messages, tools = {}, schema, effort = 'low', maxTokens = 3000 }) => {
  if (!isReady()) throw new AiError('no API key');
  const usage = { input: 0, output: 0 };
  const history = [...messages];
  const offered = Object.entries(tools).map(([name, t]) => ({ name, description: t.description, input_schema: t.input, strict: true }));
  try {
    for (let round = 1; round <= ROUNDS; round += 1) {
      const answer = await getClient().messages.create({
        model: MODEL(), max_tokens: maxTokens,
        system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }], // the same for everybody, so it is paid once
        messages: history,
        output_config: { effort, format: { type: 'json_schema', schema } },
        ...(offered.length && { tools: offered, ...(round === ROUNDS && { tool_choice: { type: 'none' } }) }),
      });
      usage.input += answer.usage.input_tokens + (answer.usage.cache_creation_input_tokens ?? 0) + (answer.usage.cache_read_input_tokens ?? 0);
      usage.output += answer.usage.output_tokens;

      if (answer.stop_reason === 'end_turn') {
        const text = answer.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
        return { data: JSON.parse(text), usage };
      }
      if (answer.stop_reason !== 'tool_use') throw new AiError(`stopped: ${answer.stop_reason}`);
      history.push({ role: 'assistant', content: answer.content });
      const results = await Promise.all(answer.content.filter((b) => b.type === 'tool_use').map(async (call) => {
        try {
          if (!Object.hasOwn(tools, call.name)) throw new Error('Unknown tool');
          return { type: 'tool_result', tool_use_id: call.id, content: JSON.stringify(await tools[call.name].run(call.input)) };
        } catch (error) {
          console.error(`AI tool ${call.name}:`, error.message);
          return { type: 'tool_result', tool_use_id: call.id, is_error: true, content: 'This could not be looked up.' };
        }
      }));
      history.push({ role: 'user', content: results });
    }
    throw new AiError('no answer after looking things up');
  } catch (error) {
    const failed = error instanceof AiError ? error : new AiError(explain(error));
    failed.usage = usage;
    throw failed;
  }
};

module.exports = { converse, isReady, AiError, MODEL };
