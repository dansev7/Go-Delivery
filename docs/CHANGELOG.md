# Changelog

## Unreleased

### Added
- The customer app and the rider app have the Market Signal look of the websites, with a Light, Dark or System theme under You or Profile.
- The rider sees on the home screen how much cash is to hand in, and on a delivery which of its three steps is on.
- The theme (System, Light, Dark) can be chosen before signing in, is right from the first moment a page shows, and is remembered for the account.
- Every field says what is wrong with it in words that screen readers tie to the field, and every chart offers its figures as a table.
- A customer website: browse without an account, order, pay, follow the order. Its start page presents the service.
- Search in plain words, dishes for you, and a food assistant, on the website and in the app.
- Insights for restaurants (forecast, dishes, busy hours, what guests write about) and for the office (trends, unusual days), each with an assistant for questions.
- Help with an order: customers report what went wrong, the office answers.
- Restaurants and riders can apply to join. The office approves, and only then an account is made.
- Riders see the best delivery first, can skip one, and see how punctual they are.
- Own habits for customers, and welcome pages in the app.
- Changes of an order appear at once on open websites.
- A dark theme for the websites.
- `npm run demo`: a made-up city with 70 days of orders.
- Component tests of the website.
- Dishes can have options (size, extras) with prices, and customers can leave a note for the kitchen.
- Several addresses with a note and the exact spot for the rider, favourite restaurants, and ordering the same again.
- Promo codes, a delivery fee, a smallest order and payment in cash, all set by the office and off at first.
- The checkout shows every part of the price before ordering, and the server refuses an order at another price.
- Customers can cancel until the restaurant accepts. Restaurants and the office give a reason, which the customer reads.
- A "ready" step. Riders slide once at pickup and once at delivery, can give a delivery back, and see cash to collect.
- Customers see how far the rider is. Restaurants can pause new orders.
- The office has pages for money (payouts, commission, cash held by riders, double payments), promotions, reviews and settings.
- Everything to put the project online: `render.yaml`, a guide (DEPLOYMENT.md), a backup script, and photos that can live in the database for hosts that forget their files.
- Refund button for the office: a cancelled order is refunded in full through Chapa, never twice, and the customer hears when the money is back.
- Notifications for customers and riders while the app is closed. Each app must first be linked to Expo, see NOTIFICATIONS.md.
- Times for payment, promise, confirmation, pickup, delivery and cancellation of each order.
- Customers can get their rider's name, phone and vehicle; riders get the pickup address and a summary of the bag.
- Restaurant positions for the rider's map.
- Rider earnings for each of the last 7 days.
- Restaurant dashboard redesigned: orders on a time line from paid to promised, switch a dish to sold out, sales compared with the period before, ratings by dish, and settings with opening hours and map position. It also works on a phone.
- Admin dashboard redesigned: figures against the period before, a list of orders that need attention (late, not accepted, no rider, refund to make) with who to call, searchable orders and accounts, riders and what they are delivering.
- `packages/web/`: one theme, sign-in and set of components for both dashboards.
- Customer app redesigned: every screen, with arrival times first, a day slider on the home page, live order tracking, and standard or Ethiopian clock.
- Rider app redesigned: live map with restaurants and the road to them, duty switch, slide to deliver, a dark screen after sunset, earnings by day, and history with early or late.
- Unpaid orders can be paid later from the Orders page.
- The order survives moving between screens, and a dish can be added from its own page.
- `packages/mobile/`: one theme, API client and set of components for both mobile apps.

### Security
- Assistants only read, only what the asker may see, and within daily limits. The AI key stays on the server.
- `.env` files of the apps are no longer in the project.
- Deleting an account also removes complaints' texts and the application.
- Riders no longer get the phone number and place of past customers, and restaurants cannot look up riders.
- A rider who holds cash or has a delivery cannot be deleted.
- The server refuses orders and payments when a restaurant is closed.
- Changing a password signs out every other phone and computer.
- Only dishes a customer received can be rated; a restaurant could be rated by anyone before.
- Limits on the size and number of requests, and security headers on every answer.
- API addresses that no app used are removed.

### Changed
- The three websites have the Market Signal look of the handoff: new colours in light and dark, Inter as typeface, Noto Sans Ethiopic ready for Amharic. The phone apps follow.
- Folders have clear names: `apps/{api,customer,rider,restaurant,admin}` and `packages/{mobile,web}`. Run `npm run setup` once after updating.
- Unpaid orders are cancelled after an hour.
- Database changes run once instead of at every start.
- Customers and riders stay signed in for a month, restaurants and the office for a day.
- Much faster with a lot of data, see PERFORMANCE.md. Answers are compressed, and long lists come in pages.
- Express 5. `node --watch` replaces nodemon.
- Both dashboards are TypeScript and React 19, without MUI, Tailwind or Chart.js. Amounts are in birr, not dollars.
- Changing a restaurant leaves everything that was not sent as it is.
- Both mobile apps are TypeScript and no longer use NativeWind.
- Each app accepts only its own kind of account.
- Riders can take orders that are still being prepared.
- Riders see a customer's phone number only after accepting the order.
- A dish can be rated once per customer, after delivery. Ratings on dishes and restaurants follow the reviews.
- Deleting a dish, restaurant or customer keeps past orders. Paid orders cannot be deleted.
- Days and weeks are counted in Addis Ababa time (`APP_TIMEZONE`).
- The unused multi-company module is off unless `ENABLE_SAAS=true`.

### Fixed
- A payment that arrives late or twice is noticed and can be returned.
- An order with a started payment can no longer be deleted.
- The dashboards show what a customer paid without the delivery fee, because customers are not charged for it.
- The restaurant dashboard keeps looking for orders while its tab is in the background, and rings until a new order is answered.
- The About page names Addis Ababa as the city served.
- An expired login returns to the sign-in page (mobile apps).
- The contact pages call and email support. Before, the customer button did nothing and the rider form only pretended to send.
- Search finds kinds of food and places, not only names.
- Earnings no longer mix the same week or month of different years.
- Restaurant managers get only their own restaurant from the restaurant list.

After updating, run `npm --prefix apps/api run setup-db` once.

### Security
- Upgrade Vite 5 to 8 in both dashboards, closing a critical advisory.

### Removed
- Packages no code used, in the dashboards and the API.

### Documentation
- Audit, strategy, roadmap, architecture, decisions, known issues and technology inventory. Outdated documents moved to `docs/archive`.

## December 2026
- Mobile apps upgraded to Expo SDK 58, images stored as files, production mode works.
- Broken screens repaired in all four apps.
- Accounts, orders and payments secured, with 28 API tests.
- One-command setup and local development scripts.

Details: [first phase](archive/PHASE1_CHANGES.md), [second phase](archive/PHASE2_CHANGES.md).
