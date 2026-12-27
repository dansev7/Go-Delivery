# Local development

One backend and one PostgreSQL database serve all four apps.

| App | Folder | Address |
|---|---|---|
| Backend API | `Final_Backend` | http://localhost:5000 (health check: `/health`) |
| Admin dashboard | `Admin Panel/admin_panel` | http://localhost:5174 |
| Restaurant dashboard | `Restaurant Panel/restaurant_panel` | http://localhost:5175 |
| Customer app (Expo) | `client` | Expo dev server on port 8081 |
| Rider app (Expo) | `rider` | Expo dev server on port 8082 |

Run every command below from the repository root. They work in PowerShell, macOS and Linux terminals.

## First-time setup

You need Node.js 18 or newer (tested with 22), PostgreSQL 12 or newer (tested with 16), and Android Studio if you want an emulator.

1. Make sure PostgreSQL is running (see below).
2. Create your settings file, then set `DB_PASSWORD` in `Final_Backend/.env` to your own PostgreSQL password. If it contains `#`, put it in double quotes. Git ignores this file, so your passwords stay on your computer.

```bash
cp Final_Backend/.env.example Final_Backend/.env
```

3. Install everything, prepare the database and create the test accounts:

```bash
node scripts/setup.mjs
```

It is safe to run again: existing data is kept.

### Accounts

Anyone can sign up as a customer in the app. Restaurant managers and riders are created by an admin, in the admin dashboard under *User Management*. To create your own admin:

```bash
npm --prefix Final_Backend run create-admin -- you@example.com YourPassword1 "Your Name"
```

### Test accounts

All use the password `Test1234` and exist only for local development.

| Role | Email |
|---|---|
| Admin | `admin@godelivery.test` |
| Restaurant managers | `manager1@godelivery.test`, `manager2@godelivery.test` |
| Customer | `customer@godelivery.test` |
| Rider | `rider@godelivery.test` |

## Every day

**PostgreSQL** normally starts with the computer. If it doesn't:

- Windows: open *Services*, find `postgresql-x64-…`, choose *Start*.
- Linux: `sudo systemctl start postgresql`
- macOS (Homebrew): `brew services start postgresql@16`

**Backend and both dashboards**, in one terminal:

```bash
node scripts/dev.mjs web
```

Or each in its own terminal:

```bash
node scripts/dev.mjs backend
```

```bash
node scripts/dev.mjs admin
```

```bash
node scripts/dev.mjs restaurant
```

**Mobile apps**, each in its own terminal, with the backend running:

```bash
node scripts/dev.mjs client
```

```bash
node scripts/dev.mjs rider
```

**Stop:** press `Ctrl+C` in each terminal. PostgreSQL can stay running.

**Run the security tests** (needs PostgreSQL; uses its own temporary database):

```bash
npm --prefix Final_Backend test
```

**Check that everything still talks to each other** (backend must be running; this creates a test order and review):

```bash
node scripts/smoke-test.mjs
```

## Android emulator

1. In Android Studio open *Device Manager* and start a virtual device that includes Google Play services (the rider map needs them).
2. Start `client` or `rider` as above and press `a` in that terminal. Expo installs the matching Expo Go app and opens the project. If Expo Go shows its own introduction the first time, tap through it.

Inside the emulator, `localhost` means the emulator itself. The computer is reachable at `10.0.2.2`, which the script uses automatically.

The rider home screen waits for a location: set one in the emulator under *Extended controls (…) → Location*.

## Physical Android phone

1. Connect the phone and the computer to the same Wi-Fi.
2. Install the **Expo Go version for SDK 51** from https://expo.dev/go. The current Play Store version does not open SDK 51 projects.
3. Start the app with the computer's network address, then scan the QR code in Expo Go:

```bash
node scripts/dev.mjs client --device
```

```bash
node scripts/dev.mjs rider --device
```

The script prints the API address it chose. If that isn't your Wi-Fi address, pass the right one instead, for example `--ip 192.168.1.20`.

If the phone can't connect, open `http://<computer address>:5000/health` in the phone's browser. If that fails, the firewall is blocking it. On Windows, allow Node.js on *private* networks when prompted, or run this in PowerShell **as administrator**:

```powershell
New-NetFirewallRule -DisplayName "Go Delivery dev" -Direction Inbound -Protocol TCP -LocalPort 5000,8081,8082 -Action Allow -Profile Private
```

An iPhone can't install the older Expo Go, so use Android for now.

## Payments (Chapa)

The customer app creates the order first, then opens Chapa's payment page. The backend asks Chapa whether the payment went through before marking the order as paid, and a restaurant can only confirm paid orders. This needs internet access and a **test** secret key from your own Chapa dashboard, in `Final_Backend/.env`:

```
CHAPA_URL=https://api.chapa.co/v1
CHAPA_AUTH=<your Chapa test secret key>
```

Chapa rejects email addresses whose domain can't receive mail, so `customer@godelivery.test` can browse but not pay. To test a payment, sign up in the customer app with a real email address and enter a first and last name.

## Installable Android builds

This guide covers Expo Go. A standalone APK needs changes that aren't made yet:

- `client/app.json`: the scheme `Food_Delivery` contains an underscore, which isn't valid in a URL, so an installed app opens on "Unmatched Route"
- `client/package.json`: `expo-permissions` is unused and doesn't compile with SDK 51
- `rider`: needs your own Google Maps API key
- both apps: need an HTTPS backend, or permission to use plain HTTP

## Problems

| Message or symptom | Cause |
|---|---|
| `Wrong or missing password` or `28P01` | `DB_PASSWORD` in `Final_Backend/.env` isn't your PostgreSQL password |
| `JWT_SECRET is missing or unsafe` | Run `npm --prefix Final_Backend run setup-db`, which generates a new one |
| `Too many attempts` when signing in | 10 wrong passwords in 15 minutes; restart the backend to clear it |
| `ECONNREFUSED` on 5432 | PostgreSQL isn't running |
| `EADDRINUSE` or "Port 5174 is already in use" | The app, or another project, is already using that port. The dashboard ports are set at the top of `scripts/dev.mjs` |
| Mobile app shows `Network Error` | Backend stopped, wrong address, or firewall |
| "Project is incompatible with this version of Expo Go" | Expo Go isn't the SDK 51 version |
| Rider app stays on "Loading current location..." | No location: set one in the emulator, or turn on location on the phone, then reopen the app |
| `Failed to connect to /127.0.0.1:8081` on a phone | The app was started without `--device` |
| Mobile app still uses an old address | Restart the script; stop any older Expo terminal first |
