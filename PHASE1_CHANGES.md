# Phase 1: changes made to get the project running

No screens were redesigned, no features removed and no technology replaced. Each change fixes something that stopped the existing code from working.

## Backend (`Final_Backend`)

| File | Why |
|---|---|
| `migrations/002_add_tenant_id_to_existing_tables.sql` | Inserted text into a JSONB column, so the migration never completed |
| `migrations/003_rollback_tenant_migration.sql` | Also removes what migration 004 adds |
| `migrations/004_default_tenant_on_insert.sql` (new) | `tenant_id` became required but no query supplied it, so every new user, restaurant and order failed; fills it in automatically |
| `migrate.js` | Runs migration 004 with the others |
| `setup-db.js` (new) | Creates and migrates the database in one command, without `psql` |
| `seed-dev.js` (new) | Creates clearly named test accounts and restaurants |
| `package.json` | Adds the `setup-db` and `seed` commands |
| `controllers/userController.js` | Login response now also has `token` and `user` at the top level, where all four apps read them |
| `controllers/chapaController.js` | Payment requests went to Chapa's base address instead of `/transaction/initialize` |
| `routes/chapaRoutes.js` | Adds the payment path the customer app calls |
| `controllers/riderController.js`, `queries/riderQueries.js`, `routes/riderRoutes.js` | Adds the paths the rider app and admin dashboard call; completing an order read the wrong parameter |
| `queries/restaurantQueries.js` | Opening hours typed as plain text broke restaurant creation |

## Admin dashboard (`Admin Panel/admin_panel/src`)

| File | Why |
|---|---|
| `App.jsx` | Refreshing the page signed you out |
| `pages/SignIn.jsx` | Login succeeded but the app didn't register it; the first click on *Sign In* was lost |
| `pages/UserManagementPage.jsx`, `pages/ProfilePage.jsx`, `components/RiderManagement/RiderDetail.jsx` | Read the data from the wrong place in the API response |

## Restaurant dashboard (`Restaurant Panel/restaurant_panel/src`)

| File | Why |
|---|---|
| `routes/RestaurantRoutes.jsx` | Refreshing the page signed you out |
| `pages/SigninPage.jsx` | Same login problems as admin; also stored the manager's ID as the restaurant's ID |
| `pages/RestaurantManagementPage.jsx`, `pages/UserManagementPage.jsx` | Use the correct manager ID and response format |
| `pages/ReviewPage.jsx` | Didn't send the login token |

## Customer app (`client/app`)

| File | Why |
|---|---|
| `(restaurants)/FoodDetailScreen.jsx`, `(restaurants)/MenuScreen.jsx`, `(restaurants)/OrderDetailScreen.jsx`, `(tabs)/HomeScreen.jsx`, `(tabs)/ProfileScreen.jsx` | Used a component that was never defined, which crashed the screen |

## Rider app (`rider`)

| File | Why |
|---|---|
| `package.json`, `package-lock.json` | `react-native-maps` was used but not listed as a dependency |
| `app/(tabs)/HomeScreen.jsx` | Asked for a low-power location, which an emulator never answers, so the home screen stayed on "Loading current location..."; now asks for GPS accuracy |

## Repository root

| File | Why |
|---|---|
| `scripts/setup.mjs`, `scripts/dev.mjs`, `scripts/smoke-test.mjs` (new) | One-command setup, start and integration check |
| `LOCAL_DEVELOPMENT.md` (new) | How to run everything |

No `.env` file was changed.
