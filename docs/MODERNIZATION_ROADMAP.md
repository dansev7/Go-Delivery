# Roadmap

Status: done, **now**, next, later. A milestone is done when its acceptance line is true and pushed.

| # | Milestone | Status | Accepted when |
|---|---|---|---|
| 1 | Audit, strategy, dependency security | done | Documents match the code; dashboards have no known vulnerabilities |
| 2 | Order lifecycle and data reliability | done | Riders can take cooking orders, times are recorded, ratings update, paid orders cannot be deleted; all covered by tests |
| 3 | Shared mobile design system | done | Theme, API client and components used by both apps |
| 4 | Customer app redesign | built, needs a check on a phone | Every screen below works with real data, old screens removed |
| 5 | Rider app redesign | built, needs a check on a phone | Same |
| 6 | Restaurant dashboard redesign | done | Same, React 19, no MUI |
| 7 | Admin dashboard redesign | done | Same |
| 8 | Live updates and notifications | built, apps still have to be linked to Expo | An order change reaches the other apps without reloading |
| 9 | Security and performance pass | done | Lists are paged, load tested, Express 5, newer Node LTS |
| 10 | Professional ordering: options, addresses, promo codes, cash, fees, payouts, two-step delivery | done | Every rule is covered by tests, all four apps walked through |
| 11 | Smart platform: website, assistants, insights, complaints, applications, live updates, dark theme, demo data | done | Each point below is ticked |
| 12 | Release readiness | **now**, waits for the owner | Real payment tested, licensed photos, backups, deployment guide |

The approved design is on the [design board](https://claude.ai/artifact/SGowDa8LkfMeMspXTb5GuZ) (private to the project owner).

## Milestone 11 tasks
In this order, because later points build on earlier ones.

- [x] Foundation: audit, environment files, standards, development log
- [x] Design system: dark theme, skeletons, charts, menus, live updates
- [x] Discovery API: public menus, search in plain words, suggestions, own insights
- [x] AI service: provider, limits, cost control, built-in fallback
- [x] Customer website with a public landing page
- [x] Restaurant insights and assistant
- [x] Rider: skip, best first, arrival estimate, statistics
- [x] Office: complaints, applications, insights and assistant
- [x] Phone apps: welcome, suggestions, assistant, help
- [x] Tests, demo data, documents, screenshots

**Decisions:** [15 to 19](TECHNICAL_DECISIONS.md). **Limits:** no real AI key, payment or phone was available for a test; the rest is in [KNOWN_ISSUES.md](KNOWN_ISSUES.md). Every change is in the [development log](DEVELOPMENT_LOG.md).

## Milestone 2 tasks
- [x] Record accepted, picked up and delivered times
- [x] Let riders see and take orders that are being prepared
- [x] Give customers their rider's name and phone, and riders the pickup address
- [x] Hide customer phone numbers until a rider accepts
- [x] Update ratings with each review; only allow reviews of delivered dishes
- [x] Stop deletion of paid orders and keep order history
- [x] Fix rider earnings across years, remove broken endpoints
- [x] Put the SaaS module behind a switch

## Screens to keep when redesigning
**Customer website:** start page, food, restaurant, checkout, orders, order, you, ask, join, sign in, information.
**Customer app:** welcome, sign in, sign up, home, search, restaurant, dish, checkout with Chapa, payment success, orders, order detail, review, profile, edit profile, change password, contact, FAQ, about, privacy, terms.
**Rider:** sign in, map home, available deliveries, accepted deliveries, earnings, history, profile and its pages.
**Restaurant:** sign in, dashboard, orders, menu, restaurant details, reviews, account.
**Admin:** sign in, dashboard, restaurants, orders, categories, riders, users, account.

## Needs a business decision
The commission, the delivery fee, whether to accept cash, and an email provider. The first three are switches under Settings.
