# Go Delivery: final report

29 December 2026. Covers the whole modernisation, with the professional ordering milestone in detail. Branch `claude/dreamy-edison-zcy1qp`.

**In short:** the essential functions of a food delivery platform are built and tested on a development machine. The project is ready for a trial with test payments. It is **not ready for public orders** until the seven points in part 14 marked "before launch" are done. Most need accounts, keys or decisions that only the owner has.

## 1. The original architecture

One Express API and one PostgreSQL database served four apps: customer and rider (Expo), restaurant and admin (React). That shape was right and stays.

| Sound | Weak |
|---|---|
| Separate apps for four kinds of user | Rules spread over controllers and screens; no tests |
| Prices came from the server for most requests | Payments could be believed without asking Chapa |
| A normalised database | Deleting a restaurant or customer deleted its orders |
| | Nearly the same code written two or four times |
| | A database of any size made lists slow; no paging |

The first audit has 21 findings, this milestone added 6. All 27 are fixed ([PROJECT_AUDIT.md](../PROJECT_AUDIT.md)).

## 2. Research and what we took from it

| Source | What professionals do | What we did |
|---|---|---|
| [Uber Eats order integration](https://developer.uber.com/docs/eats/guides/order-integration), [order management](https://merchants.ubereats.com/us/en/academy/order-edits/) | Restaurants accept in a short window, then mark food ready for pickup | "Ready" step; orders nobody accepts are flagged to the office |
| [DoorDash courier status](https://developer.doordash.com/docs/marketplace/how_to/dasher_status_webhooks) | Assigned, arrived and picked up are different events | Taking a delivery and picking it up are two steps |
| [Baymard, food delivery 2026](https://baymard.com/research-articles/food-delivery-and-takeout-quantitative-ux-insights-2026), [launch study](https://baymard.com/research-articles/food-delivery-takeout-launch) | Show fees early, make options clear, allow changes at checkout, offer reordering | Full price before ordering, options with prices, quantities at checkout, "Order again" |
| [Ethiopian delivery services](https://african.business/2015/11/economy/ethiopias-takeaway-army-hits-the-streets) | Income from a delivery fee and a charge to restaurants | Both exist as settings |

Local habits for cash and telebirr could not be confirmed from a published source. Cash is therefore a switch, off by default. Decide it with local knowledge.

## 3. Folder structure

| Original | Now |
|---|---|
| `Final_Backend/{routes,controllers,queries,utils}` | `apps/api`, plus `services` (business rules), `migrations` 004 to 013, `tests` |
| `client`, `rider`: own copies of theme, buttons, API code | `apps/customer`, `apps/rider`, sharing `packages/mobile` |
| `Admin Panel/admin_panel`, `Restaurant Panel/restaurant_panel`: own copies | `apps/admin`, `apps/restaurant`, sharing `packages/web` |
| No scripts | `scripts`: setup, smoke test, load test, backup |
| No documents beyond the README | `docs` |

The folders got these names after the rest was finished (decision 14). `package.json` in the main folder starts and checks everything: `npm run setup`, `npm run dev`, `npm test`.

Lines of code, original to now: customer app 3,093 to 1,900; rider app 1,890 to 960; admin 3,181 to 985; restaurant 2,106 to 850. The shared folders add 1,570. The API grew from 9,271 to 11,440, tests included.

## 4. Architecture improvements

| Change | Why | Better how |
|---|---|---|
| `services/ordering.js` prices both checkout and order | Two calculations drift apart | A customer cannot pay something else than was shown |
| `services/orderFlow.js` is the only place that moves an order | Each controller had its own rules | The same steps for all four apps; no going back |
| `services/payments.js` keeps every payment attempt | Only the last one was known | Late and double payments are noticed |
| Settings in the database | Fees were in code | The office changes them without a developer |
| Two shared folders | Every fix was made up to four times | One fix, all apps |

## 5. Features kept

Sign-up and sign-in per role, restaurants, categories, menus and photos, search, cart, Chapa payment, orders, reviews, rider duty and earnings, and management of restaurants, riders, people and categories. The multi-company module is kept but off, because nothing uses it.

## 6. Features added

| For | Added |
|---|---|
| Customers | Dish options and kitchen notes, several addresses with an exact spot, favourites, promo codes, cash, price details, cancelling, order again, live steps with rider distance, notifications* |
| Restaurants | Ready step, pause, options editor, refusing with a reason, commission in the sales figures, a bell for new orders |
| Riders | Separate pickup and delivery, giving a delivery back, cash to collect and to hand in, notes and exact spot, directions, live map |
| Office | Money with payouts and downloads, cash hand-in, refunds, double payments, promotions, review moderation, fee settings, a list of orders that need attention |

\* Built and tested, but phones receive them only after the apps are linked to Expo (part 14).

## 7. Features improved

Tracking (six timed steps instead of a status word), ratings (only for received dishes, always up to date), opening hours (checked by the server), earnings (by day), deletion (keeps the books), and search, sales and order lists (paged, compared with the period before).

## 8. Removed, and why

| Removed | Why |
|---|---|
| 25 API addresses | No app used them, several were broken |
| MUI, Tailwind, Chart.js, NativeWind, nodemon and other packages | Replaced by a small shared set or by Node itself |
| `test-api.js`, `test-db.js`, `sample_data.sql` | Manual test files, replaced by real tests and `npm run seed` |
| A contact form that only pretended to send | It now calls or writes to support |
| Restaurants looking up any rider | No screen used it, and it showed private details |

About 80 unused photos and logos were found and **not** deleted. They are yours; say so and they go.

## 9. Database changes

Ten migrations, 004 to 013. They add; they never drop a table or a filled column. This milestone:

- **012**: price parts of an order, cash, notes, position, cancel reason, `ready`; options on dishes; tables `CustomerAddresses`, `Favorites`, `PromoCodes`, `Settings`.
- **013**: `Payments`, every attempt at Chapa.

**Tested on a copy** built by the previous version with 200,005 orders: 012 took 7 seconds, and orders, totals, items and reviews were identical before and after, also when run again. 013 was tested on the smaller development database.

**Going back:** make a backup first (`scripts/backup.mjs`). An order from the previous server version is still accepted by the new database (tested), but that version does not know "ready" and cash. After real orders with those, restore the backup or go forward with a fix.

**Note:** unpaid orders older than an hour are cancelled the first time the new server runs. They are not deleted.

## 10. Design

One language in all apps: plum and yellow, one typeface, and a yellow sun that always shows a time, because "when does it come?" is the question. Standard or Ethiopian clock. Each page has loading, empty and error states. Dashboards work on a phone: at 390 px wide no page scrolls sideways. Buttons have names for screen readers and are at least 40 to 44 px high. New in this milestone: the options sheet, checkout, address book, money and settings pages, and a price example that changes while the office types.

## 11. Security

| Change | Prevents |
|---|---|
| Server decides prices, fees and discounts; promo codes are locked while used | Cheaper orders, a code used too often |
| Payments are confirmed with Chapa, by amount and currency | False "paid" messages |
| A new password ends all logins | Use of a stolen login |
| Limits on size and number of requests, security headers | Guessing passwords, overloading |
| Contact details only during a delivery | Collecting customers' phone numbers |
| Ownership checks on every record | Reading other people's orders |

No card data touches the system: customers type it on Chapa's page. No secrets are in the current code. **One old database password is still in the Git history** and must be changed (part 14).

## 12. Performance

Measured with 200,000 orders and 100 people at once ([PERFORMANCE.md](../PERFORMANCE.md)). Of 13 kinds of request, 11 answer 95% within 200 ms. The office overview takes 1.5 s under that load; it took 6.3 s before. The restaurant list went from 63 KB to 1.8 KB. No request failed.

## 13. Tests

| Check | Result |
|---|---|
| API tests against a real database, with a stand-in for Chapa and Expo | 84 of 84 |
| Smoke test through the running API | 24 of 24 |
| Type checks (4 apps), lint and build (2 dashboards) | Pass |
| Android bundles of both mobile apps | Built |
| Walkthrough in a browser: order with options, code and cash; Chapa payment; cancel; pause; ready; pickup; delivery; cash hand-in | Pass, no errors in the console |
| Independent code review | 11 findings, all fixed, most with a test |

The tests cover races too: two customers and the last use of a code, two riders and one order, one rider taking four at once, a repeated order request, double refunds.

**Not tested:** a real phone, the real Chapa service, real notifications, and the hosted setup.

## 14. What is open

| Point | Who | When |
|---|---|---|
| Change the database password that is in the Git history | You | Now |
| Try one payment and one refund with the Chapa test key | You | Before launch |
| Try both apps on a phone | You | Before launch |
| Link the apps to Expo for notifications ([NOTIFICATIONS.md](../NOTIFICATIONS.md)) | You | Before launch |
| Google Maps key; a route service meant for business | You | Before launch |
| Replace photos without a known licence | You choose, I can build it in | Before launch |
| Legal texts: country and city are still blanks | You, with a lawyer | Before launch |
| Password reset by email | Needs an email provider | Soon after |
| Payouts are calculated but transferred by hand | Needs the Chapa business account | Later |
| Rider position only while the delivery is on the screen; no guest browsing; no map to pick a point | Development | Later |

The full list is in [KNOWN_ISSUES.md](../KNOWN_ISSUES.md).

## 15. Deployment requirements

Prepared, not executed. [DEPLOYMENT.md](../DEPLOYMENT.md) has the steps for Render and Neon, which are free or almost free to start.

- Node 22 or newer and PostgreSQL
- Set at the host, never in Git: `DATABASE_URL`, `JWT_SECRET`, `CHAPA_AUTH`, `ALLOWED_ORIGINS`, `PUBLIC_API_URL`, `NODE_ENV=production`
- `npm run setup-db` (runs by itself at every deployment) and `npm run create-admin`
- Chapa's webhook pointing to `/api/chapa/webhook`
- Daily backups, and one restore tried
- Commission, delivery fee, rider pay and cash decided under Settings

## 16. Production readiness

| Area | State |
|---|---|
| Ordering, kitchen, delivery, office | Complete and tested |
| Money | Correct against a stand-in; the real Chapa is unproven |
| Security | Good, once the old password is changed |
| Speed | Enough for a city start on one server |
| Mobile apps | Work in a browser and build for Android; unproven on phones |
| Legal, photos, keys | Missing |

**Verdict:** ready for a closed trial with a few restaurants and Chapa's test mode. Not ready for the public. With the points marked "before launch" done and passed, it is.

**One business warning:** with the settings as they are, customers pay no delivery fee, you take no commission, and each rider earns 25 Br per delivery. Every order costs you 25 Br. Set your fees before the first real order.
