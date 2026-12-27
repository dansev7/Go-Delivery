# Project audit

27 December 2026. Method: read the code, ran the test suite, the end-to-end check and both dashboards in a browser. Not covered: load testing, a real Chapa payment, and the mobile apps on a phone during this audit.

## What exists

Customers order food in a mobile app and pay through Chapa. Restaurants confirm paid orders in a web dashboard. Riders accept and deliver them in a second mobile app. Admins manage everything in another dashboard. One API and one PostgreSQL database serve all four. See [the architecture](ARCHITECTURE.md).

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
| 11 | Medium | Order lists have no limit and the apps reload them every 5 seconds | Planned |
| 12 | Medium | Dashboards show dollars instead of birr | Planned with the redesign |
| 13 | Medium | Logins last 24 hours, and an expired one shows a message but does not return to the sign-in page | Fixed in the customer app |
| 14 | Low | 45 debug log lines on the server | Fixed |
| 16 | High | The rider's map never showed a restaurant: the database had nowhere to store positions | Fixed on the server; restaurants still need a way to set theirs |
| 15 | Low | README described Stripe, Socket.io and GPS tracking, which do not exist | Fixed |

## What is sound

- Prices, fees and statuses are decided by the server.
- An order becomes paid only after the server asks Chapa and compares the amount.
- Access is checked per record, and queries are parameterised.
- Passwords are hashed with bcrypt; sign-in attempts are limited.
- Images are checked by content and stored as files.
- GitHub builds every app and runs the API tests on every push.

## Deployment

There is no deployed environment and no deployment configuration. The server supports production settings (`DATABASE_URL`, SSL, proxy) and the tests run in production mode.
