# Architecture strategy: preserve, replace or rebuild?

Decided 27 December 2026. Evidence comes from this repository; anything that is a judgement is marked *(judgement)*.

## Decision

**Hybrid.** Keep and modernise the backend and database. Replace the presentation layer of all four apps, one app at a time, on the same API. Switch off the unused multi-company (SaaS) module.

| Part | Verdict | Why |
|---|---|---|
| PostgreSQL schema | Preserve, extend | Normalised, foreign keys, checks and indexes. Lacks status times and keeps order history too loosely |
| Orders, payments, access control | Preserve | Server-side prices, Chapa verification and ownership checks are correct and covered by tests |
| Other backend modules | Improve | Working but uneven: dead endpoints, debug logging, inconsistent replies |
| SaaS tenants and billing | Switch off | 2,314 of about 7,500 backend lines. No app calls it, and it exposes public endpoints |
| Customer and rider apps | Replace screens | The approved design changes nearly every screen, and the two apps copy each other |
| Restaurant and admin dashboards | Replace screens | Same reason; MUI and Tailwind are mixed, amounts are shown in dollars |
| Expo, React, Vite, PostgreSQL | Keep | All current and supported |

## What is there today

| Area | Lines | Assessment |
|---|---|---|
| Backend (Express 4, raw SQL through `pg`) | about 7,500 | 106 routes. Queries are parameterised. 28 integration tests against the real server |
| Admin dashboard (React 18, MUI 6, Tailwind 3) | 2,888 | No tests |
| Restaurant dashboard (same) | 2,031 | No tests |
| Customer app (Expo 58, NativeWind 4) | 2,256 | No tests |
| Rider app (same) | 1,585 | No tests. 11 of 22 files shared by name with the customer app differ by 14 lines or fewer |

## Key problems

1. An order the kitchen marks "preparing" can never be taken by a rider.
2. Nothing records when an order was accepted, picked up or delivered, so lateness and speed cannot be measured.
3. Reviews are stored but restaurant and dish ratings are never updated.
4. Orders disappear when their restaurant or customer is deleted, and a restaurant can delete a paid order.
5. No shared code between the two mobile apps, or between the two dashboards.
6. No types and no frontend tests, so interface mistakes are only found by hand.

None of these comes from the choice of stack or from the shape of the database. That is why a complete rebuild is not justified.

## Options compared

| | 1. Modernise everything in place | 2. Hybrid (chosen) | 3. Complete rebuild |
|---|---|---|---|
| Size of change *(judgement)* | Medium, but screens are edited and then redesigned | Medium to large | Largest: also redo payments, access control, data migration |
| Usable during the work | Yes | Yes, app by app | Only at the end |
| Risk to data | Low, additive migrations | Low, additive migrations | High |
| Risk to payments and security | Low | Low, code stays | High, proven code is rewritten |
| Maintenance afterwards | Two styling systems and copied code remain | One design system, shared mobile code | One codebase, new unknowns |
| Performance and scale | Same backend | Same backend, lighter frontends | No measured need for more |

## Selected stack

| Layer | Choice | Reason |
|---|---|---|
| Database | PostgreSQL 16 | Fits relational orders and money. Supported until November 2028 |
| API | Node.js, Express, `pg` | Works and is tested. Express 5 is a planned, contained upgrade. A new framework would buy nothing users notice |
| Mobile | Expo SDK 58, React Native, TypeScript, `StyleSheet` with shared tokens | Already current. Tokens in code remove NativeWind, which ties the apps to Tailwind 3 |
| Shared mobile code | `packages/mobile/` folder, bundled by Metro | One theme, API client and set of components without publishing packages |
| Dashboards | Vite 8, React, TypeScript, plain CSS with tokens | The design needs little that MUI provides |
| Live updates | Polling now, Server-Sent Events later | Updates flow one way. Simpler to run than WebSockets |
| Tests | `node:test` on the API, Playwright on the dashboards, type checks everywhere | Covers the paths that lose money or orders first |

Considered and not chosen: Next.js (no public pages to render on a server), NestJS or Fastify (rewrite without a user benefit), an ORM (30 simple queries), microservices and Kubernetes (one small service), GraphQL (four known clients).

## How the change is made safely

1. Database changes only add. Each has a migration that can run twice.
2. The API keeps answering old app versions while new screens are built.
3. Each app is replaced screen by screen, and old code is deleted only once its replacement works.
4. Every step is tested, committed and pushed on its own.

## Risks

| Risk | Mitigation |
|---|---|
| New screens lose a working feature | Screen-by-screen list in [the roadmap](MODERNIZATION_ROADMAP.md); old screen stays until parity |
| Mobile behaviour differs from the web preview | Test on a real phone before calling an app done |
| Real Chapa payments behave differently from the test stand-in | One real test payment before release |
| The SaaS module turns out to be wanted | It is behind `ENABLE_SAAS`, not deleted |

## Long-term maintenance

Node.js 22 reaches end of life on 30 April 2027, so CI and setup move to a newer LTS first. Versions are reviewed each quarter in [the inventory](TECHNOLOGY_INVENTORY.md).
