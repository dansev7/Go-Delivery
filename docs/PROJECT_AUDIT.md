# Project audit

Two audits so far. The first (December 2026) looked for faults and is below. The second compares the product with the vision of a complete, AI-assisted platform.

## Second audit: what a complete platform still lacks (30 December 2026)

| Area | Works today | Missing |
|---|---|---|
| Customer | Phone app: discovery, options, cart, checkout, tracking, favourites, addresses, promo codes, cancelling, reviews | A website; browsing without an account; suggestions; an assistant; search in plain words; insight into own spending; complaints |
| Restaurant | Live kitchen, menu with options, sales, reviews, hours, pause | Forecast, which dishes rise or fall, busy hours, what guests complain about, an assistant for questions |
| Rider | Map, duty switch, two-step delivery, cash, earnings, history | Skipping a delivery, best delivery first, arrival estimates, own statistics |
| Office | Overview, problems, orders, people, money, promotions, reviews, settings | Complaints, applications of new restaurants and riders, warnings about unusual days, bottlenecks, an assistant |
| Everywhere | One design language, tests, security | Dark theme, updates the moment something changes, component tests, API and database documents, demo data |

Not planned, because they would add cost or risk without use today: microservices, a vector database (menus are small enough for ordinary search), a second mobile framework.

## First audit

27 December 2026. Method: read the code, ran the test suite, the end-to-end check and both dashboards in a browser. Not covered: load testing, a real Chapa payment, and the mobile apps on a phone during this audit.

## What exists

Customers order food in a mobile app and pay through Chapa. Restaurants confirm paid orders in a web dashboard. Riders accept and deliver them in a second mobile app. Admins manage everything in another dashboard. One API and one PostgreSQL database serve all four. See [the architecture](ARCHITECTURE_OVERVIEW.md).

## Findings

Severity: **critical** (security or lost orders), **high** (wrong or missing results), **medium**, **low**.

| # | Severity | Finding | Status |
|---|---|---|---|
| 1 | Critical | Vite 5 in both dashboards had a critical advisory | Fixed |
| 2 | Critical | Orders marked "preparing" are invisible to riders and cannot be accepted | Fixed |
| 3 | High | A restaurant can delete a paid order; deleting a restaurant or customer deletes its orders | Fixed |
| 4 | Low | Three rider endpoints that no app calls are broken: `GET /api/deliveries` answers with nothing, and reading or saving `/api/riders/profile/me` fails | Fixed |
| 5 | High | Ratings on restaurants and dishes never change after a review. Anyone can review a dish they never ordered | Fixed |
| 6 | High | No times recorded for accepted, picked up or delivered | Fixed |
| 7 | High | Every rider sees every waiting customer's phone number before accepting | Fixed |
| 8 | Medium | Weekly and monthly rider earnings also count the same week or month of earlier years | Fixed |
| 9 | Medium | Unused SaaS module with public endpoints is always on | Fixed |
| 10 | Medium | "Today" is counted in the server's time zone, not Addis Ababa's | Fixed |
| 11 | Medium | Order lists have no limit and the apps reload them every 5 seconds | Fixed: pages, and every 10 to 15 seconds |
| 12 | Medium | Dashboards show dollars instead of birr | Fixed |
| 13 | Medium | Logins last 24 hours, and an expired one shows a message but does not return to the sign-in page | Fixed: a month for customers and riders, a day for restaurants and the office |
| 14 | Low | 45 debug log lines on the server | Fixed |
| 16 | High | The rider's map never showed a restaurant: the database had nowhere to store positions | Fixed |
| 15 | Low | README described Stripe, Socket.io and GPS tracking, which do not exist | Fixed |
| 17 | High | A stolen login kept working for a day after the password was changed | Fixed: a new password ends all logins |
| 18 | High | Any customer could rate any restaurant, without ordering and without limit | Fixed: only received dishes can be rated |
| 19 | Medium | Anyone could send 20 MB requests without signing in, and as many as they liked | Fixed: 100 KB without photos, 300 requests a minute per person |
| 20 | Medium | Every request wrote to the users table | Fixed: at most every 15 minutes |
| 21 | Low | 25 API addresses no app used, some of them broken | Removed |
| 22 | Critical | Deleting an unpaid order, or paying twice, could lose a customer's payment without a trace | Fixed: every attempt is kept and rechecked |
| 23 | High | Accepting a delivery counted as picking it up, so customers read "on the way" while the food was cooking | Fixed: two steps |
| 24 | High | Riders could page through the phone numbers of all past customers | Fixed |
| 25 | High | Nobody could see what restaurants and riders are owed | Fixed: Money page |
| 26 | Medium | Riders could take any number of orders, and could not give one back | Fixed: three at most, returnable until pickup |
| 27 | Medium | Old database steps ran again at every start | Fixed: once |

## What is sound

- Prices, fees and statuses are decided by the server.
- An order becomes paid only after the server asks Chapa and compares the amount.
- Access is checked per record, and queries are parameterised.
- Passwords are hashed with bcrypt; sign-in attempts are limited.
- Images are checked by content and stored as files.
- GitHub builds every app and runs the API tests on every push.

## Deployment

There is no deployed environment yet; [DEPLOYMENT.md](DEPLOYMENT.md) describes how to make one. The server supports production settings (`DATABASE_URL`, SSL, proxy) and the tests run in production mode.
