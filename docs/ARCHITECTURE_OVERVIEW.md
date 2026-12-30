# Architecture

```mermaid
flowchart LR
  W[Customer website<br/>React] --> API
  C[Customer app<br/>Expo] --> API
  R[Rider app<br/>Expo] --> API
  K[Restaurant dashboard<br/>React] --> API
  A[Admin dashboard<br/>React] --> API
  API[API<br/>Express] --> DB[(PostgreSQL)]
  API --> F[Uploaded images<br/>on disk]
  API <--> P[Chapa payments]
  API --> AI[Claude<br/>only with a key]
  API --> N[Expo<br/>notifications]
  R --> O[OSRM<br/>road routes]
```

| Part | Folder |
|---|---|
| API | `apps/api`: `routes` (who may call), `controllers` (what happens), `queries` (SQL), `utils/access.js` (who owns what) |
| Customer website | `apps/web` |
| Customer app | `apps/customer` |
| Rider app | `apps/rider` |
| Restaurant dashboard | `apps/restaurant` |
| Admin dashboard | `apps/admin` |
| Shared by the websites | `packages/web`: sign-in, components, charts, assistant panel, live updates |
| Shared by the phone apps | `packages/mobile`: the same for phones. Its rules for carts, prices, times and legal texts also serve the website |
| Setup and checks | `scripts` |

## Life of an order

```mermaid
stateDiagram-v2
  [*] --> pending: customer orders
  pending --> confirmed: restaurant accepts (paid, or cash)
  pending --> cancelled: customer, restaurant, office, or not paid in an hour
  confirmed --> preparing: kitchen starts
  confirmed --> cancelled
  preparing --> ready: food is ready
  preparing --> cancelled
  ready --> on_the_way: rider picks up
  ready --> cancelled
  on_the_way --> delivered: rider delivers
```

`payment_status` is separate: `pending`, `paid`, `failed` or `refunded`. Only the server sets `paid`, after asking Chapa, or when a cash order is delivered. `Payments` keeps every attempt: a second one that also arrives is an `extra` payment, which the office returns under Money.

A rider can take an order from `confirmed` on (`rider_id`), at most three at once, and give it back until pickup. A restaurant may skip steps but not go back. All moves go through `services/orderFlow.js`.

## Money

| Column | Meaning |
|---|---|
| `food_price` | The dishes with their options |
| `discount` | From a promo code; the platform pays for it |
| `customer_fee` | Delivery, as the customer pays it |
| `total_price` | What the customer pays: food - discount + fee |
| `commission` | What the platform keeps of the food |
| `delivery_fee` | What the rider earns |

The restaurant gets food - commission. The platform keeps commission + fee - discount - rider pay. Each order stores its own amounts, so changing a setting never changes the past. `services/ordering.js` prices both the checkout and the order.

## Live updates

A page that is open listens at `GET /api/live`. When an order changes, the server sends its number to the customer, the restaurant, the rider and the office, and the page fetches the order in the usual way. So no private data passes through this channel. Pages also ask again now and then, in case the connection was lost.

This works within one server. With several, they need a shared channel, for example PostgreSQL's `LISTEN`.

## Discovery, insights and AI

Search, suggestions, forecasts and unusual days are calculations in `services/` that need no AI. The assistants are a layer on top: they look things up through the same functions. [AI.md](AI.md) describes the limits and what happens without a key.

## Records

The database records when each step happened. `promised_at` is the payment time plus the restaurant's usual delivery time.

Deleting a dish or restaurant hides it. Deleting a person who has orders erases their details. Orders always stay.

## Rules that must hold

1. Clients never send prices, fees or payment results that are trusted.
2. Every route names the roles allowed, and every record is checked for ownership.
3. AI only reads. Whatever changes something is pressed by a person.
4. Database changes are additive migrations in `apps/api/migrations`, run by `npm run setup-db`, safe to repeat, and run once unless a file changes.

Setup is described in [LOCAL_DEVELOPMENT.md](../LOCAL_DEVELOPMENT.md).

## Layers of the API

| Folder | Does | Must not |
|---|---|---|
| `routes` | Names the address, the roles and the checks | Hold rules |
| `controllers` | Reads the request, answers with a status and a message | Contain SQL (older ones still have a little) |
| `services` | Business rules: pricing, order steps, payments, refunds, notifications, settings | Know about HTTP |
| `queries` | SQL | Decide who may do something |
| `utils`, `middlewares` | Sign-in, access, images, limits | |
