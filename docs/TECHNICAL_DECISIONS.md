# Technical decisions

Newest first. Each entry says what was decided and why.

## 22. The phone apps ask for their colours, they do not import them (2027-01-01)
The apps now have Market Signal too: the same colour values as the websites (a test compares the two files), Inter, and Light, Dark or System.
Colours used to be constants that every screen imported. A constant cannot change while the app runs, so each component now asks `useTheme()` for the colours and `useStyles()` for the shared shapes. That touched every screen once, but the theme changes at once, without a restart and without losing one's place, also when the phone itself turns dark at sunset.
The choice is read from the phone's storage before the first screen is drawn, and kept in the account as `metadata.theme.app`. What the account remembers wins at sign-in.
Two things went away with the old look: the sky and skyline drawings, and the rider app's own night colours on the delivery screen, which the dark theme replaces. The map follows the theme.
Inter is shipped with Latin letters only (86 KB a weight, not 340). Amharic falls back to the phone's own typeface, which on Android is Noto Sans Ethiopic. When the translation arrives and a phone turns out to lack it, the font is added then.
Amber means a promised time in the apps as well. So the rider's own position on the map is blue, and cash to collect is a blue notice, not an amber one.

## 21. The theme is set in the page head, and remembered in three places (2027-01-01)
A page must never show in the wrong theme, not even for a moment. So a few lines of plain JavaScript (`packages/web/themeInit.js`) are written into the head of each website at build time and set the theme before anything is drawn. If scripts do not run at all, the style sheet follows the device by itself.
The choice is kept in the browser (each website its own, they are different addresses), and for people who are signed in also in their account (`Users.metadata.theme.web`), so it follows them to another computer. What the account remembers wins. The phone apps will keep their own value (`app`): a phone in the sun and a desk at night are different places.
`light-dark()` in CSS would avoid writing the dark colours twice, but older phones do not know it; a test keeps the two copies alike.

## 20. Market Signal replaces the first design (2027-01-01)
The handoff (`Go_Delivery_Product_and_Technical_Handoff.md`) sets one look for all apps: warm neutral surfaces, a deep green-black dark theme, tomato red for the main action only, amber for the arrival time, Inter and Noto Sans Ethiopic. The websites have it; the phone apps follow. Three rules came out of checking its colours:
- Every pair that carries text keeps 4.5:1 in both themes (computed, and scanned on 27 pages).
- Amber on white is only 2.3:1, so amber is a filled background with dark text, never a thin line or icon on a light surface.
- Red is kept for the main action and for danger. The chosen menu entry, messages and tooltips are dark on light; charts are green.
The sky backgrounds and the skyline drawing are gone: the handoff asks for information before decoration. The arrival time stays the one thing that stands out on a page, now as an amber plate.

## 19. The website is an app of its own (2026-12-30)
Visitors must see food without installing or signing up. `apps/web` shares the sign-in and components of the dashboards and the cart rules of the phone app, so a price is worked out in one place. It is not rendered on the server: hosting stays free, but search engines see less.

## 18. Live updates with server-sent events (2026-12-30)
Only the server has something to say, so WebSockets would add work without use. The channel carries order numbers only.

## 17. Search and suggestions without AI (2026-12-30)
Rules understand prices, tastes and spelling mistakes in milliseconds and cost nothing. A vector database would be one more service for a few thousand dishes. Limits: words the rules do not know are searched literally.

## 16. AI is optional and only reads (2026-12-30)
Every question has a built-in answer, so a missing key, a full limit or a failure never stops anybody. Tools cannot change anything, and people decide about refunds, applications and complaints.

## 15. Claude Haiku as the model (2026-12-30)
The questions are short and the facts come from our database, so the cheapest current model should do. That fits the wish for almost free hosting. It has not been tried with a real key; `AI_MODEL` changes it without new code.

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
