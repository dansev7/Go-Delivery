# Architecture

```mermaid
flowchart LR
  C[Customer app<br/>Expo] --> API
  R[Rider app<br/>Expo] --> API
  K[Restaurant dashboard<br/>React] --> API
  A[Admin dashboard<br/>React] --> API
  API[API<br/>Express] --> DB[(PostgreSQL)]
  API --> F[Uploaded images<br/>on disk]
  API <--> P[Chapa payments]
  R --> O[OSRM<br/>road routes]
```

| Part | Folder |
|---|---|
| API | `Final_Backend`: `routes` (who may call), `controllers` (what happens), `queries` (SQL), `utils/access.js` (who owns what) |
| Customer app | `client` |
| Rider app | `rider` |
| Restaurant dashboard | `Restaurant Panel/restaurant_panel` |
| Admin dashboard | `Admin Panel/admin_panel` |
| Setup and checks | `scripts` |

## Life of an order

```mermaid
stateDiagram-v2
  [*] --> pending: customer orders
  pending --> confirmed: restaurant accepts a paid order
  pending --> cancelled
  confirmed --> preparing: kitchen starts
  confirmed --> cancelled
  preparing --> cancelled
  confirmed --> on_the_way: rider accepts
  preparing --> on_the_way: rider accepts
  on_the_way --> delivered: rider delivers
```

`payment_status` is separate: `pending`, `paid`, `failed` or `refunded`. Only the server sets `paid`, after asking Chapa.

The database records when each step happened. `promised_at` is the payment time plus the restaurant's usual delivery time.

Deleting a dish or restaurant hides it. Deleting a person who has orders erases their details. Orders always stay.

## Rules that must hold

1. Clients never send prices, fees or payment results that are trusted.
2. Every route names the roles allowed, and every record is checked for ownership.
3. Database changes are additive migrations in `Final_Backend/migrations`, run by `npm run setup-db`, and safe to repeat.

Setup is described in [LOCAL_DEVELOPMENT.md](../LOCAL_DEVELOPMENT.md).
