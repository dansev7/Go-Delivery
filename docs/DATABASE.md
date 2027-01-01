# Database

PostgreSQL. The structure is made by `apps/api/setup-db.js` and the files in `apps/api/migrations`. Each file runs once; `MigrationMarks` remembers which.

```mermaid
erDiagram
  Users ||--o| Riders : "is a"
  Users ||--o{ Restaurants : manages
  Users ||--o{ CustomerAddresses : has
  Users ||--o{ Favorites : likes
  Restaurants ||--o{ MenuItems : offers
  Restaurants ||--o{ Orders : receives
  Users ||--o{ Orders : places
  Riders ||--o{ Orders : delivers
  Orders ||--|{ OrderItems : contains
  MenuItems ||--o{ OrderItems : "sold as"
  Orders ||--o{ Payments : "paid by"
  Orders ||--o{ Complaints : about
  MenuItems ||--o{ RatingsAndReviews : rated
  PromoCodes ||--o{ Orders : "used in"
  Riders ||--o{ SkippedDeliveries : skips
  Applications |o--o| Users : "becomes"
```

| Table | Holds |
|---|---|
| `Users` | Everybody, with `role`: customer, rider, restaurant_manager, admin. A higher `token_version` ends all logins. `metadata.theme` remembers the chosen theme, for the websites and the phone apps apart |
| `Riders` | Vehicle, on duty or not, last position |
| `Restaurants`, `Categories` | Opening hours, position, pause. `deleted_at` hides, nothing is lost |
| `MenuItems` | Dishes. `options` is JSON: groups with choices and prices |
| `Orders` | State, payment state, every amount, and the time of each step |
| `OrderItems` | Dishes as they were ordered: price and chosen options are copies |
| `Payments` | Every payment attempt and its refund |
| `PromoCodes`, `Settings` | Codes; commission, fees, smallest order, cash |
| `RatingsAndReviews` | One per customer and dish. Database triggers keep the averages |
| `CustomerAddresses`, `Favorites`, `PushTokens` | Belongings of a customer; go with the account |
| `Complaints` | What went wrong with an order, and the office's answer. One open per order |
| `Applications` | Restaurants and riders who want to join. An account is made only on approval |
| `SkippedDeliveries` | Passed on by a rider; offered to them again after 15 minutes |
| `AiUsage`, `AiAnswers` | Questions and tokens per person and day; kept summaries |
| `StoredImages` | Photos, only with `IMAGE_STORE=database` |
| `Tenants` and tables starting with it, `SubscriptionPlans`, `UserTenants`, `Branches` | An old multi-company module, off unless `ENABLE_SAAS=true`. Every record belongs to one default company |

## Rules
- Migrations only add. Nothing that holds data is dropped.
- Days and weeks are those of `APP_TIMEZONE` (Addis Ababa).
- Orders are never deleted once paid. A deleted person becomes "Deleted user".
