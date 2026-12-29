# Technical decisions

Newest first. Each entry says what was decided and why.

## 14. Folders `apps` and `packages` (2026-12-29)
`Admin Panel/admin_panel`, `Final_Backend` and `client` mixed four ways of naming and repeated themselves. Now each program is one folder in `apps`, and shared code is in `packages`. The two phone apps stay separate because they are separate apps in the stores; the two websites because restaurants should not load the office's code. npm workspaces were not used: the phone apps and websites need different React versions, and Expo must decide its own.

## 13. Every payment attempt is kept (2026-12-29)
An order used to remember only its last Chapa reference, so a first attempt that arrived late was lost and a double payment went unseen. `Payments` keeps them all, the server looks again for a day, and an order with a started payment cannot be deleted.

## 12. Money rules start neutral (2026-12-29)
Commission, delivery fee, smallest order and cash are settings of the office, all off at first. Switching them on is a business decision. Orders store their own amounts.

## 11. Taking an order and picking it up are two steps (2026-12-29)
Uber Eats and DoorDash both separate "courier assigned", "ready for pickup" and "picked up". With one step, customers read "on the way" while the food was still cooking.

## 10. Options of a dish are JSON on the dish (2026-12-29)
Options are always read and saved together with their dish. Separate tables would add three joins and no use. The order keeps a copy of the names and prices chosen.

## 9. Render and Neon for hosting (2026-12-28)
The owner wants hosting that is free or almost free. Render and Neon cost nothing for a trial and grow to about $20 a month without changing the project. A small rented server would cost less than that for real orders, but somebody would have to update and repair it. Oracle's free server was left out: its limits were halved in 2026 and idle machines can be taken back.

## 8. Cancelled orders are refunded in full, started by a person (2026-12-28)
The owner decided that a cancelled order is always refunded in full. The office presses one button and Chapa sends the money; nothing is sent automatically, so a wrong cancellation costs nothing until somebody confirms it. An order counts as refunded only when Chapa says so. After an unclear answer the server never asks a second time, because that could pay twice.

## 7. Order times and ratings are kept by database triggers (2026-12-27)
Orders change from four places (customer payment, restaurant, rider, admin). A trigger records the time whichever one does it, so none can forget.

## 6. Hybrid modernisation, not a rebuild (2026-12-27)
Keep the backend and database, replace the screens. Full reasoning in [ARCHITECTURE_STRATEGY.md](ARCHITECTURE_STRATEGY.md).

## 5. TypeScript for new frontend code (2026-12-27)
Rewritten screens use TypeScript in strict mode. The backend stays JavaScript with integration tests: converting it would touch proven payment code without changing behaviour.

## 4. Shared mobile code in a folder, not a package (2026-12-27)
`packages/mobile/` is read directly by Metro. npm workspaces would change how the project is installed on every computer for no extra benefit yet.

## 3. SaaS module behind a switch (2026-12-27)
No app uses it. `ENABLE_SAAS=true` turns its routes on. The tables stay, because existing rows refer to the default tenant.

## 2. Images as files (2026-12)
Stored by content hash in `UPLOAD_DIR` and cached for a year, instead of base64 text in the database.

## 1. The server confirms payments (2026-12)
Apps and webhooks only say which transaction to check. The server asks Chapa and compares amount and currency.
