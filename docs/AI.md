# AI in Go Delivery

**State:** built and tested against a stand-in for the AI service. It has **not been tried with a real key yet**, because there is none. Without a key every feature below still answers, from fixed rules, and says so on the screen.

## What uses AI, and what does not

| Feature | For | With a key | Without a key |
|---|---|---|---|
| Food assistant | Customers | Claude looks through the menus and recommends | Rules understand kinds of food, prices, "fast", "near" |
| Restaurant assistant | Managers | Claude looks up the restaurant's own figures | Answers the usual questions from the same figures |
| Office assistant | Administrators | Claude looks up totals of the whole service | Same |
| Summary on the Insights pages | Managers, office | Written by Claude from the figures on the page | Sentences from fixed rules |
| Search in plain words, suggestions, forecast, review themes, unusual days, best delivery first | Everybody | Never use AI: they are ordinary calculations | Same |

Every answer carries `source: "ai"` or `source: "built-in"`, and every screen shows which it was.

## How a question is answered

```mermaid
sequenceDiagram
  participant App
  participant API
  participant Claude
  participant DB as Database
  App->>API: question and the last messages
  API->>DB: is there a share left for today?
  API->>Claude: question, rules, list of tools
  Claude->>API: search_food(words, highest price)
  API->>DB: search, only what this person may see
  API->>Claude: dishes found
  Claude->>API: reply and the numbers of the dishes
  API->>DB: read these dishes again
  API->>App: reply, dishes with real prices, source
```

If any step fails, takes over 25 seconds or is over the limit, the built-in answer is used.

## Rules that protect people and data

- The key stays on the server. No app or website contains it.
- Tools only read. The assistant cannot order, cancel, refund, approve or change anything.
- The server decides whose data a tool reads: a manager's restaurant comes from their login, and nothing in a question can change it.
- The office assistant gets totals, never names, phone numbers or addresses of customers.
- Dishes are shown from the database, not from the text of the model. Dishes that do not exist are dropped, and a reply with a price nobody gave is replaced.
- Reviews and descriptions are written by others: the model is told to treat them as information, and it has nothing it could be talked into doing.
- For allergies and strict diets the assistant sends people to the restaurant.

## Cost

| Limit | Default | Setting |
|---|---|---|
| Questions per person and minute | 12 | in the code |
| Questions per person and day | 40 | `AI_DAILY_QUESTIONS` |
| Tokens for everybody per day | 3,000,000 | `AI_DAILY_TOKENS` |

The model is `claude-haiku-5-5`, the cheapest current one, at $0.10 per million tokens read and $0.50 per million written (prices of December 2026). At the default limit a day therefore costs at most about $1.50. Questions that are being answered when the limit is reached are still finished. `AI_MODEL` selects a stronger model at a higher price.

Summaries are kept as long as the figures stay the same, up to 7 days. The office sees questions and tokens under Settings.

## Switching it on

1. Create a key at [platform.claude.com](https://platform.claude.com) and set a spending limit there too.
2. Put it in `apps/api/.env` as `ANTHROPIC_API_KEY`, or in the settings of your host.
3. Restart the API and ask the food assistant something. Under the answer it must say "AI answer. It can be wrong."
4. Try questions in Amharic and English, a price in dollars, and one that has nothing to do with food.

The questions of customers are then sent to Anthropic. The privacy text of the apps says so.

## In the code

| File in `apps/api/services` | Does |
|---|---|
| `ai/provider.js` | The only place that talks to the AI service |
| `ai/ask.js`, `ai/limits.js` | Limits, fallback, kept answers |
| `ai/foodAssistant.js`, `ai/restaurantAssistant.js`, `ai/officeAssistant.js` | Rules, tools and checks of each assistant |
| `foodWords.js`, `discover.js`, `suggestions.js` | Plain words, search, suggestions |
| `insights/` | Forecast, review themes, figures, unusual days |
