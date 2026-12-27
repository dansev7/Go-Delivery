# Go Delivery

A food delivery platform for Addis Ababa: two mobile apps, two web dashboards and one API.

| App | For | Built with |
|---|---|---|
| Customer app | Browse restaurants, order, pay with Chapa, follow the order, review dishes | Expo, React Native |
| Rider app | See nearby restaurants on a map, accept deliveries, track earnings | Expo, React Native, react-native-maps |
| Restaurant dashboard | Accept orders, manage the menu, read reviews and sales | React, Vite |
| Admin dashboard | Manage restaurants, riders, users, categories and orders | React, Vite |
| API | Everything above | Node.js, Express, PostgreSQL |

## Run it

You need Node.js 22.13 or newer and PostgreSQL. Set `DB_PASSWORD` in `Final_Backend/.env` first; [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md) explains each step.

```bash
node scripts/setup.mjs
```

```bash
node scripts/dev.mjs web
```

Admin opens on http://localhost:5174 and Restaurant on http://localhost:5175. For the phone apps, see [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md).

## Test it

```bash
npm --prefix Final_Backend test
```

The tests start the real server with its own temporary database and a stand-in for Chapa.

## How it is built

- Prices and payment results are decided by the server, never by an app.
- An order counts as paid only after the server has checked it with Chapa.
- Each person can reach only their own records.

More: [architecture](docs/ARCHITECTURE.md), [strategy](docs/ARCHITECTURE_STRATEGY.md), [roadmap](docs/PROJECT_ROADMAP.md), [decisions](docs/TECHNICAL_DECISIONS.md), [audit](docs/PROJECT_AUDIT.md), [known issues](docs/KNOWN_ISSUES.md), [technologies](docs/TECHNOLOGY_INVENTORY.md), [changelog](docs/CHANGELOG.md).
