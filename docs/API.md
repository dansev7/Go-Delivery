# API

Base address on your computer: `http://localhost:5000/api`. Everything is JSON, except photos, which are sent as `multipart/form-data`.

- **Signing in:** `POST /users/login {email, password}` answers `{token, user}`. Send it as `Authorization: Bearer <token>`.
- **Errors:** a status of 400 or higher with `{message}`, written so that it can be shown to people.
- **Who may:** checked for each address *and* each record. "Own" means the record belongs to who asks.
- **Lists** come in pages where they can grow (`?page=`).

## Visitors, without an account

| Request | Answer |
|---|---|
| `GET /public/restaurants`, `/public/restaurants/:id` | Restaurants; one with menu and reviews |
| `GET /public/categories`, `/public/popular` | Kinds of food; most ordered dishes that can be had now |
| `GET /public/search?q=spicy chicken under 300 birr&lat=&lng=` | `{dishes, total, exact, wants}`. `exact` is false when only something close was found |
| `POST /public/applications` | Asks to join as a restaurant or rider. Five an hour |
| `POST /users/register` | A customer account. Only the office can make other accounts |
| `POST /users/login` | Ten wrong passwords in 15 minutes, then a pause |

## Customers

| Request | Does |
|---|---|
| `POST /orders/:restaurantId/quote {items, promoCode}` | What it costs, before ordering |
| `POST /orders/:restaurantId {items, requestId, addressId, paymentMethod, total, …}` | Orders. The same `requestId` never makes a second order. Refused when `total` is not today's price |
| `GET /orders/customer/orders`, `GET /orders/:id` | Own orders. While it is on the way: rider, distance and `arrives_in` minutes |
| `PUT /orders/:id/cancel` | Until the restaurant accepts |
| `POST /chapa/initiate-payment {order_id, from: 'web'}` | The address of Chapa's payment page |
| `GET /chapa/verify-payment/:orderId` | Asks Chapa again |
| `/customers/addresses`, `/customers/favorites` | Own addresses and favourites |
| `GET /customers/suggestions`, `GET /customers/insights` | Dishes for you; own habits |
| `GET, POST /customers/complaints` | What went wrong, and the answers |
| `POST /reviews` | Only for dishes that were delivered |

## Restaurants

| Request | Does |
|---|---|
| `GET /orders/restaurant/:restaurantId` | Own orders |
| `PUT /orders/:id/status {order_status, reason}` | `confirmed`, `preparing`, `ready` or `cancelled` |
| `GET, PUT /restaurants/:id`, `PUT /restaurants/pause` | Own restaurant; no new orders for a while |
| `/menu-items…` | Own menu |
| `GET /restaurants/sales`, `/restaurants/insights?days=7`, `/restaurants/insights/summary?days=7` | 7, 30 or 90 days |

## Riders

| Request | Does |
|---|---|
| `PUT /riders/status/:riderId`, `PUT /riders/position` | On duty; where they are |
| `GET /riders/available-orders?lat=&lng=` | Waiting deliveries, best first, with `distance_km` |
| `PUT /riders/accept-order/:id`, `/skip/:id`, `/release/:id`, `/picked-up/:id`, `/mark-delivered/:id` | The steps of a delivery |
| `GET /riders/accepted-orders`, `/delivered-orders`, `/stats`, `GET /earnings/:riderId` | Own work and pay |

## Office

| Request | Does |
|---|---|
| `GET /admin/overview`, `/orders`, `/money`, `/reviews` | Figures and lists |
| `GET /admin/insights?days=30`, `/insights/summary`, `/ai-usage` | Trends, unusual days, use of AI |
| `POST /admin/orders/:id/refund`, `/payments/:reference/refund`, `/riders/:id/cash-received` | Money. Always started by a person |
| `GET /admin/complaints`, `POST /admin/complaints/:id/solve {answer}` | |
| `GET /admin/applications`, `POST /admin/applications/:id/{approve,decline}` | Approving answers with the first password, once |
| `/admin/promos`, `/admin/settings`, `/admin/users`, `/categories`, `/riders/:riderId` | |

## Everybody who is signed in

| Request | Does |
|---|---|
| `POST /assistant/{food,restaurant,office} {messages: [{role, text}]}` | `{source, reply, next}`, with `dishes` for food. Each for its own kind of account. See [AI.md](AI.md) |
| `GET /live` | Stays open (server-sent events) and sends `{order_id}` when an order that concerns you changes. Fetch the order to see what |
| `PUT /users/preferences {client: 'web' or 'app', theme: 'auto', 'light' or 'dark'}` | Remembers the theme for the account; the profile returns it as `metadata.theme` |
| `GET /users/profile`, `PUT /users/update/:userId`, `POST /users/:userId/change-password` | Own account |

Chapa itself calls `/chapa/callback` and `/chapa/webhook`. Neither is trusted: the server then asks Chapa about the payment.
