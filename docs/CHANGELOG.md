# Changelog

## Unreleased

### Added
- Times for payment, promise, confirmation, pickup, delivery and cancellation of each order.
- Customers can get their rider's name, phone and vehicle; riders get the pickup address and a summary of the bag.
- Restaurant positions for the rider's map.
- Rider earnings for each of the last 7 days.

### Changed
- Riders can take orders that are still being prepared.
- Riders see a customer's phone number only after accepting the order.
- A dish can be rated once per customer, after delivery. Ratings on dishes and restaurants follow the reviews.
- Deleting a dish, restaurant or customer keeps past orders. Paid orders cannot be deleted.
- Days and weeks are counted in Addis Ababa time (`APP_TIMEZONE`).
- The unused multi-company module is off unless `ENABLE_SAAS=true`.

### Fixed
- Earnings no longer mix the same week or month of different years.
- Restaurant managers get only their own restaurant from the restaurant list.

After updating, run `npm --prefix Final_Backend run setup-db` once.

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
