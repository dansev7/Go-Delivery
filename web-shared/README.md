# Shared dashboard code

Design, components, sign-in and data loading used by both dashboards. Import it as `@shared/...`.
It has no packages of its own: React, axios and the rest come from the dashboard that uses it (`resolve.dedupe` in `vite.config.ts`). Times and amounts come from `../mobile-shared`, so all four apps show them the same way.
