# Phase 2: security and payment changes

`npm --prefix Final_Backend test` checks all of this against the real server.

| Area | What changed |
|---|---|
| Secrets | `Final_Backend/.env` is no longer in Git; `.env.example` replaces it. No passwords or keys are left in the code. `setup-db` generates a private JWT secret, and the server refuses to start with the old public one |
| Accounts | Public sign-up creates customers only. Admins create managers and riders; `create-admin` creates admins. The public admin sign-up page is gone |
| Passwords | At least 8 characters with a lowercase letter, an uppercase letter and a number. Emails are checked and ignore letter case. Too many wrong attempts are blocked for 15 minutes |
| Orders | The server works out the price from the menu. Customers, managers and riders only reach their own orders. Two riders can't take the same order |
| Payments | The order is created first and marked as paid only after the server checks the amount with Chapa. Restaurants can only confirm paid orders |
| Restaurants, menus, reviews, riders | Only the owner (or an admin) can change them. Rider earnings need a login |
| Errors and logs | Login tokens, addresses and database details no longer appear in responses or logs |
| Packages | Known vulnerabilities fixed where possible without major upgrades. New: `express-rate-limit`; upgraded: `bcrypt` 6 |

Also fixed because the same code was involved: "Buy Now" orders, the Change Password screens, the missing message after a wrong password, and sign-in for people without a last name or phone number.

Removed: `POST`, `PUT` and `DELETE /api/order-items` (items are sent with the order), `PUT /api/menu-items/rate/:id` (unused, let anyone overwrite a rating), and the `fix-password` scripts (contained real login details).

# Phase 2: broken features fixed

`npm --prefix Final_Backend test` also covers the server side of these.

| App | What works now |
|---|---|
| Customer | Order status updates while you watch. Each order is listed once, newest first. Unavailable dishes are hidden. Edit Profile saves name, phone and address |
| Rider | The pages under Profile open (they all crashed). Edit Profile saves. Logging out really removes the login. The sign-up page explains how to get an account instead of showing another app's template |
| Restaurant | Menu items can be edited without a new photo and marked unavailable. Orders can be deleted, and the filters work. Reviews show only this restaurant's, with the customer, dish, stars and text. Revenue counts only paid orders |
| Admin | Riders can be registered, edited and deleted. Every order status is shown. The charts use real numbers |

Riders registered by an admin can take orders immediately. Deleting a rider also deletes their account; their past orders stay.

The unused platform administrator that migration 002 creates (it has no working password) is now suspended.

# Phase 2: foundations

| Area | What changed |
|---|---|
| Mobile apps | Expo SDK 51 to 58 (React Native 0.88, React 19, NativeWind 4), so the current Expo Go works. Packages that no code used are gone; known vulnerabilities went from about 69 to 3 per app. Leftover files without working code were removed |
| Images | Stored as files in `Final_Backend/uploads` and served with caching, instead of inside the database. `setup-db` moves existing images. Only real JPG, PNG, GIF and WebP files up to 5 MB are accepted |
| Production | All apps work with `NODE_ENV=production`, and the tests run that way. `DATABASE_URL` and SSL are supported. The dashboards take the API address from `VITE_API_URL` and load each page when it is opened |
| Rider app | The home screen opens even when the location is refused or unavailable |
| Checks | GitHub builds and tests every app. Lint passes in both dashboards |
