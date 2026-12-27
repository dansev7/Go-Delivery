# Technical decisions

Newest first. Each entry says what was decided and why.

## 7. Order times and ratings are kept by database triggers (2026-12-27)
Orders change from four places (customer payment, restaurant, rider, admin). A trigger records the time whichever one does it, so none can forget.

## 6. Hybrid modernisation, not a rebuild (2026-12-27)
Keep the backend and database, replace the screens. Full reasoning in [ARCHITECTURE_STRATEGY.md](ARCHITECTURE_STRATEGY.md).

## 5. TypeScript for new frontend code (2026-12-27)
Rewritten screens use TypeScript in strict mode. The backend stays JavaScript with integration tests: converting it would touch proven payment code without changing behaviour.

## 4. Shared mobile code in a folder, not a package (2026-12-27)
`mobile-shared/` is read directly by Metro. npm workspaces would change how the project is installed on every computer for no extra benefit yet.

## 3. SaaS module behind a switch (2026-12-27)
No app uses it. `ENABLE_SAAS=true` turns its routes on. The tables stay, because existing rows refer to the default tenant.

## 2. Images as files (2026-12)
Stored by content hash in `UPLOAD_DIR` and cached for a year, instead of base64 text in the database.

## 1. The server confirms payments (2026-12)
Apps and webhooks only say which transaction to check. The server asks Chapa and compares amount and currency.
