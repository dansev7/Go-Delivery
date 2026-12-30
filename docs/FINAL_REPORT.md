# Go Delivery: report on the smart platform

30 December 2026, branch `claude/dreamy-edison-zcy1qp`. The [report on professional ordering](archive/REPORT_PROFESSIONAL_ORDERING.md) covers what was there before.

**In short:** the platform now has a public website, assistants, insights and a complete office. Everything works on a development machine. It is **ready for a trial, not for the public**: real AI, real payments and real phones have not been tried, because the keys, accounts and devices belong to the owner.

## 1. What changed overall
Four apps for people with an account became a platform anybody can look at. Nothing was rebuilt from scratch: orders, payments and accounts are the same code, extended.

## 2. Major features
Customer website with a start page, search in plain words, dishes for you, live updates, complaints with answers, applications to join, insights with a forecast, a dark theme for the websites, and a demo city with 70 days of orders.

## 3. AI
Three assistants (food, restaurant, office) and written summaries, with Claude behind the server. **They run on built-in rules until a key is set, and the screens say so.** Details, limits and cost: [AI.md](AI.md).

## 4. By role

| Role | New |
|---|---|
| Customer | Website, welcome pages, plain-word search, assistant, suggestions, own habits, help with an order |
| Restaurant | Forecast, rising and falling dishes, busy hours, what guests write about, questions |
| Rider | Best delivery first, skipping, minutes to the customer, punctuality, busiest hours |
| Office | Complaints, applications, unusual days, slow steps, questions, use of AI |

## 5. Phone apps
Reading is repeated by itself when the network drops out. Welcome pages, assistant, habits and help are new for customers; statistics and skipping for riders.

## 6. Architecture and security
- One place talks to the AI service. Its tools only read, and only what the asker may see.
- Live updates carry order numbers only, and close with the login.
- An independent review found 10 points: a retry that could order twice, prices read out of "for 2 people", chats that stopped after 20 questions, connections that were never cleaned up, skipped deliveries that never came back, an outdated cart, incomplete lists, personal data left after deleting an account, a password that could be closed by accident, and invented prices written as "ETB 150". All are fixed, most with a test.
- The last walkthrough found one more: paid dishes stayed in the cart of the website. Fixed, with a test.

## 7. Tests

| Check | Result |
|---|---|
| API tests with a real database and stand-ins for Chapa, Expo and the AI service | 127 of 127 |
| Component tests of the website | 16 of 16 |
| Smoke test through the running API | 28 of 28 |
| Types and style of all five apps, build of the three websites | Pass |
| Android bundles of both phone apps | Built |
| Accessibility scan (WCAG 2.1 AA, automatic) of 27 pages in both themes | No problems after two were fixed |
| Walkthrough in a browser: website order with cash and with Chapa's stand-in, complaint, both phone apps, all dashboards | Pass |
| Load test: 200,000 orders, 100 people at once | No request failed. Slowest: office overview 1.1 s, search 1.1 s |

**Not tested:** a real AI key, the real Chapa service, real notifications, real phones, the hosted setup. The phone apps were tried as web pages.

**Automatic checks on GitHub:** at the time of writing they were waiting in GitHub's queue, so they had not confirmed this work.

## 8. Commits
Listed one by one in the [development log](DEVELOPMENT_LOG.md), which is written from the Git history.

## 9. Documents
New: [AI](AI.md), [API](API.md), [database](DATABASE.md), [settings](ENVIRONMENT.md), [contributing](../CONTRIBUTING.md), [development log](DEVELOPMENT_LOG.md), 16 [screenshots](screenshots). Rewritten or extended: [README](../README.md), local development, deployment, architecture, decisions, roadmap, audit, performance, known issues, changelog.

## 10. What is open

| Point | Who | When |
|---|---|---|
| Change the database password that is in the old Git history | Owner | Now |
| One payment and one refund with the Chapa test key | Owner | Before launch |
| Both apps on a phone | Owner | Before launch |
| Decide the fees. As set now, customers pay no delivery fee, there is no commission, and every order costs the platform 25 Br | Owner | Before launch |
| AI key and a spending limit | Owner | When AI is wanted |
| Link the apps to Expo for notifications ([NOTIFICATIONS.md](NOTIFICATIONS.md)) | Owner | Before launch |
| Google Maps key, and a route service meant for business | Owner | Before launch |
| Photos without a known licence in the old assets; own photos of Ethiopian dishes | Owner | Before launch |
| Legal texts read by a lawyer | Owner | Before launch |
| Hosting at Render and Neon ([DEPLOYMENT.md](DEPLOYMENT.md)) | Owner | For the trial |
| Password reset by email | Needs an email provider | Soon after |

The full list is in [KNOWN_ISSUES.md](KNOWN_ISSUES.md).
