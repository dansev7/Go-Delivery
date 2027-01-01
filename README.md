# Go Delivery

A food delivery platform for Addis Ababa. Customers order on a website or in an app and see **when the food arrives** before they pay. Restaurants, riders and the office each have their own app.

![The start page: order now, eat by 12:55](docs/screenshots/website-start.webp)

## What it does

| For | Where | Highlights |
|---|---|---|
| **Customers** | Website and phone app | Search in plain words ("spicy chicken under 300 birr"), a food assistant, dish options, promo codes, Chapa or cash, live tracking, own habits, help with an order |
| **Restaurants** | Dashboard | Live orders on a time line, menu, a forecast of the coming week, what guests write about, questions about their own figures |
| **Riders** | Phone app | Best delivery first, map, slide to pick up and deliver, a dark screen after sunset, earnings and statistics |
| **The office** | Dashboard | Orders that need attention, refunds, payouts, complaints, applications, unusual days, questions about the service |

<table>
<tr>
<td><img src="docs/screenshots/app-home.webp" width="200" alt="Customer app: lunch at your door by 12:55"></td>
<td><img src="docs/screenshots/app-assistant.webp" width="200" alt="Food assistant answering with dishes"></td>
<td><img src="docs/screenshots/app-order.webp" width="200" alt="Following an order"></td>
<td><img src="docs/screenshots/rider-offer.webp" width="200" alt="Rider app: the best delivery first"></td>
</tr>
</table>

![Restaurant insights: summary, forecast and dishes](docs/screenshots/restaurant-insights.webp)

![Office insights](docs/screenshots/office-insights.webp)

The screens show the made-up demo city. Its restaurants, people and orders are not real.

## See it on your computer

You need Node.js 22.13 or newer and PostgreSQL. [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md) explains each step.

```bash
npm run setup
```

```bash
npm run demo
```

```bash
npm run dev
```

The first command asks you to set `DB_PASSWORD` in `apps/api/.env`. The second fills a **local** database with a made-up city: 8 restaurants, 60 customers and 70 days of orders.

| Open | Sign in with (password `Test1234`) |
|---|---|
| Website: http://localhost:5176 | `customer1@demo.godelivery.test` |
| Restaurant: http://localhost:5175 | `bella@demo.godelivery.test` |
| Office: http://localhost:5174 | `admin@godelivery.test` |

The phone apps start with `npm run customer` and `npm run rider`.

## How it is built

```mermaid
flowchart LR
  W[Website] --> API
  C[Customer app] --> API
  R[Rider app] --> API
  K[Restaurant dashboard] --> API
  O[Office dashboard] --> API
  API[API<br/>Node.js, Express] --> DB[(PostgreSQL)]
  API <--> P[Chapa payments]
  API --> AI[Claude<br/>optional]
  API --> N[Expo notifications]
```

| Part | With |
|---|---|
| API | Node.js, Express 5, PostgreSQL with plain SQL |
| Websites | React 19, TypeScript, Vite, own components and charts |
| Phone apps | Expo SDK 58, React Native, TypeScript |
| AI | Anthropic's SDK, on the server only |

**Rules it keeps**
- The server decides prices, payments and who may see what. The apps only show it.
- An order counts as paid only after the server has asked Chapa.
- AI reads and explains. It never orders, refunds or approves, and every answer says whether AI wrote it.
- Without an AI key everything still works, with built-in answers.

## Test it

```bash
npm test
```

```bash
npm run check
```

The first runs the API tests, against a real server with its own temporary database, and the component tests of the website. The second checks types and style everywhere.

## State of the project

Ready for a trial, **not yet for the public**. Real payments, a real AI key and real phones have not been tried. What is missing is in the [final report](docs/FINAL_REPORT.md) and the [known issues](docs/KNOWN_ISSUES.md).

## Documents

| To | Read |
|---|---|
| Start | [Local development](LOCAL_DEVELOPMENT.md), [settings](docs/ENVIRONMENT.md), [deployment](docs/DEPLOYMENT.md), [contributing](CONTRIBUTING.md) |
| Understand | [Architecture](docs/ARCHITECTURE_OVERVIEW.md), [API](docs/API.md), [database](docs/DATABASE.md), [AI](docs/AI.md), [decisions](docs/TECHNICAL_DECISIONS.md) |
| Follow | [Roadmap](docs/MODERNIZATION_ROADMAP.md), [development log](docs/DEVELOPMENT_LOG.md), [changelog](docs/CHANGELOG.md), [audit](docs/PROJECT_AUDIT.md), [performance](docs/PERFORMANCE.md), [image credits](docs/IMAGE_CREDITS.md) |
