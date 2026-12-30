# Local development

One backend and one PostgreSQL database serve all five apps.

| App | Folder | Address |
|---|---|---|
| Backend API | `apps/api` | http://localhost:5000 (health check: `/health`) |
| Admin dashboard | `apps/admin` | http://localhost:5174 |
| Restaurant dashboard | `apps/restaurant` | http://localhost:5175 |
| Customer website | `apps/web` | http://localhost:5176 |
| Customer app (Expo) | `apps/customer` | Expo dev server on port 8081 |
| Rider app (Expo) | `apps/rider` | Expo dev server on port 8082 |

Run every command below from the repository root. They work in PowerShell, macOS and Linux terminals.

## First-time setup

You need Node.js 22.13 or newer, PostgreSQL 12 or newer (tested with 16), and Android Studio if you want an emulator.

1. Make sure PostgreSQL is running (see below).
2. Create your settings file, then set `DB_PASSWORD` in `apps/api/.env` to your own PostgreSQL password. If it contains `#`, put it in double quotes. Git ignores this file, so your passwords stay on your computer.

```bash
cp apps/api/.env.example apps/api/.env
```

3. Install everything, prepare the database and create the test accounts:

```bash
npm run setup
```

It is safe to run again: existing data is kept.

**Did you set up the project before the folders were renamed?** The setup copies your `.env` and uploaded photos from `Final_Backend` to `apps/api`. When everything works, you can delete the old folders `Final_Backend`, `client`, `rider`, `Admin Panel` and `Restaurant Panel`.

### Accounts

Anyone can sign up as a customer in the app. Restaurant managers and riders are created by an admin, in the admin dashboard under *User Management*. To create your own admin:

```bash
npm --prefix apps/api run create-admin -- you@example.com YourPassword1 "Your Name"
```

### Test accounts

All use the password `Test1234` and exist only for local development.

| Role | Email |
|---|---|
| Admin | `admin@godelivery.test` |
| Restaurant managers | `manager1@godelivery.test`, `manager2@godelivery.test` |
| Customer | `customer@godelivery.test` |
| Rider | `rider@godelivery.test` |

### Demo city

To see the project with life in it, fill your local database with a made-up city: 8 restaurants, 60 customers, 8 riders and 70 days of orders. It refuses to run in production.

```bash
npm run demo
```

All use the password `Test1234`: `customer1@demo.godelivery.test`, `rider1@demo.godelivery.test`, and for the restaurants `bella`, `merkato`, `sheger`, `green`, `roast`, `buna`, `lake` or `arada`, each with `@demo.godelivery.test`.

## Every day

**PostgreSQL** normally starts with the computer. If it doesn't:

- Windows: open *Services*, find `postgresql-x64-…`, choose *Start*.
- Linux: `sudo systemctl start postgresql`
- macOS (Homebrew): `brew services start postgresql@16`

**Backend, website and both dashboards**, in one terminal:

```bash
npm run dev
```

Or each in its own terminal:

```bash
npm run api
```

```bash
npm run admin
```

```bash
npm run restaurant
```

```bash
npm run shop
```

**Mobile apps**, each in its own terminal, with the backend running:

```bash
npm run customer
```

```bash
npm run rider
```

**Stop:** press `Ctrl+C` in each terminal. PostgreSQL can stay running.

**Run all tests** (needs PostgreSQL; uses its own temporary database):

```bash
npm test
```

**Check that everything still talks to each other** (backend must be running; this creates a test order and review):

```bash
npm run smoke
```

## Android emulator

1. In Android Studio open *Device Manager* and start a virtual device that includes Google Play services (the rider map needs them).
2. Start the customer or rider app as above and press `a` in that terminal. Expo installs the matching Expo Go app and opens the project. If Expo Go shows its own introduction the first time, tap through it.

Inside the emulator, `localhost` means the emulator itself. The computer is reachable at `10.0.2.2`, which the script uses automatically.

The rider home screen waits for a location: set one in the emulator under *Extended controls (…) → Location*.

## Physical phone

1. Connect the phone and the computer to the same Wi-Fi.
2. Install **Expo Go** from the Play Store, or update it. The apps use Expo SDK 58. If the store has moved on to a newer SDK, get the SDK 58 version from https://expo.dev/go.
3. Start the app with the computer's network address, then scan the QR code in Expo Go:

```bash
npm run customer:phone
```

```bash
npm run rider:phone
```

The script prints the API address it chose. If that isn't your Wi-Fi address, pass the right one instead, for example `node scripts/dev.mjs customer --ip 192.168.1.20`.

If the phone can't connect, open `http://<computer address>:5000/health` in the phone's browser. If that fails, the firewall is blocking it. On Windows, allow Node.js on *private* networks when prompted, or run this in PowerShell **as administrator**:

```powershell
New-NetFirewallRule -DisplayName "Go Delivery dev" -Direction Inbound -Protocol TCP -LocalPort 5000,8081,8082 -Action Allow -Profile Private
```

## Payments (Chapa)

The customer app creates the order first, then opens Chapa's payment page. The backend asks Chapa whether the payment went through before marking the order as paid, and a restaurant can only confirm paid orders. This needs internet access and a **test** secret key from your own Chapa dashboard, in `apps/api/.env`:

```
CHAPA_URL=https://api.chapa.co/v1
CHAPA_AUTH=<your Chapa test secret key>
```

Chapa rejects email addresses whose domain can't receive mail, so `customer@godelivery.test` can browse but not pay. To test a payment, sign up in the customer app with a real email address and enter a first and last name.

## AI

Without a key the assistants answer from built-in rules. To try real AI, see [docs/AI.md](docs/AI.md).

## Installable Android builds

This guide covers Expo Go. A standalone APK also needs:

- a backend with an HTTPS address, set as `EXPO_PUBLIC_API_URL` when building
- for the rider app: your own Google Maps API key in `app.json` (`android.config.googleMaps.apiKey`)

## Putting it online

[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) has the steps for Render and Neon. In short:

- **Backend:** set `NODE_ENV=production`, `JWT_SECRET` (a long random text), `DATABASE_URL`, `DB_SSL=true`, `TRUST_PROXY=1`, `ALLOWED_ORIGINS` (the addresses of the three websites), `WEB_URL` (the customer website), `PUBLIC_API_URL` and `CHAPA_AUTH`. Run `npm run setup-db` once, then `npm start`. `UPLOAD_DIR` must be on a disk that survives restarts, or uploaded photos are lost.
- **Websites:** build with `VITE_API_URL=https://your-api/api npm run build` and host the `dist` folder. Send every address to `index.html`.

## Problems

| Message or symptom | Cause |
|---|---|
| `Wrong or missing password` or `28P01` | `DB_PASSWORD` in `apps/api/.env` isn't your PostgreSQL password |
| `JWT_SECRET is missing or unsafe` | Run `npm --prefix apps/api run setup-db`, which generates a new one |
| `Too many attempts` when signing in | 10 wrong passwords in 15 minutes; restart the backend to clear it |
| `ECONNREFUSED` on 5432 | PostgreSQL isn't running |
| `EADDRINUSE` or "Port 5174 is already in use" | The app, or another project, is already using that port. The dashboard ports are set at the top of `scripts/dev.mjs` |
| Mobile app shows `Network Error` | Backend stopped, wrong address, or firewall |
| "Project is incompatible with this version of Expo Go" | Update Expo Go, or install the SDK 58 version from https://expo.dev/go |
| Rider app stays on "Loading current location..." | No location: set one in the emulator, or turn on location on the phone, then reopen the app |
| `Failed to connect to /127.0.0.1:8081` on a phone | The app was started without `:phone` |
| Mobile app still uses an old address | Restart the script; stop any older Expo terminal first |
