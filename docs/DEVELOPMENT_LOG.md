# Development log

Every change of the smart platform milestone, oldest first. Written by `node scripts/dev-log.mjs` from the Git history; do not edit it by hand.

Type checks and the tests of the changed part ran before a commit; the whole set ran several times and at the end. The results are in [FINAL_REPORT.md](FINAL_REPORT.md).

| # | Commit | Date | Phase | What | Where |
|---|---|---|---|---|---|
| 1 | `7598652` | 2026-12-30 | Foundation | docs(audit): compare the product with the vision of a complete platform | docs |
| 2 | `2307640` | 2026-12-30 | Foundation | docs(roadmap): plan the smart platform milestone | README.md, docs |
| 3 | `9c58de1` | 2026-12-30 | Foundation | chore(api): read .env with Node itself instead of dotenv | apps/api |
| 4 | `1096c15` | 2026-12-30 | Foundation | chore(env): keep .env files out of Git and add examples | .gitignore, apps/admin, apps/customer, apps/restaurant and more |
| 5 | `118df1a` | 2026-12-30 | Foundation | docs(standards): write down how we work and check every app with one command | CONTRIBUTING.md, package.json, scripts |
| 6 | `2954709` | 2026-12-30 | Foundation | docs(log): keep a development log made from the Git history | docs, scripts |
| 7 | `6f7ef32` | 2026-12-30 | Platform | feat(api): understand food wishes written in plain words | apps/api |
| 8 | `208819c` | 2026-12-30 | Platform | feat(api): open menus and food search to visitors without an account | apps/api |
| 9 | `34fb4a7` | 2026-12-30 | Platform | feat(api): suggest dishes from a customer's own orders and show their habits | apps/api |
| 10 | `2601e75` | 2026-12-30 | AI | feat(ai): connect Claude on the server, with an honest built-in fallback | apps/api |
| 11 | `78ce440` | 2026-12-30 | AI | feat(ai): limit questions per person and tokens per day, and remember answers | apps/api |
| 12 | `7b2e9db` | 2026-12-30 | AI | feat(ai): food assistant that recommends only dishes on a menu | apps/api |
| 13 | `3f37a86` | 2026-12-30 | Platform | feat(api): forecast orders and find themes in reviews | apps/api |
| 14 | `aad497e` | 2026-12-30 | Platform | feat(api): facts about a restaurant: trends per dish, busy hours, returning guests | apps/api |
| 15 | `76b48f9` | 2026-12-30 | AI | feat(ai): assistant and summary for restaurant managers | apps/api |
| 16 | `e3e8b45` | 2026-12-30 | Platform | feat(api): notice unusual days, slow steps and unreliable restaurants | apps/api |
| 17 | `fe8af39` | 2026-12-30 | AI | feat(ai): assistant and summary for the office | apps/api |
| 18 | `2a63d2c` | 2026-12-30 | Platform | feat(api): complaints about an order, answered by the office | apps/api |
| 19 | `dde9302` | 2026-12-30 | Platform | feat(api): applications of new restaurants and riders | apps/api |
| 20 | `7824c5f` | 2026-12-30 | Platform | feat(api): best delivery first, skipping, own statistics and arrival estimates | apps/api |
| 21 | `f23bf6b` | 2026-12-30 | Platform | feat(api): tell open pages at once when an order changes | apps/api |
| 22 | `23d5e42` | 2026-12-30 | Design system | design(design): colour tokens for a dark theme | apps/admin, apps/restaurant, packages/web |
| 23 | `f685618` | 2026-12-30 | Design system | feat(design): choose light, dark or the setting of the computer | apps/admin, apps/restaurant, packages/web |
| 24 | `3e9d26b` | 2026-12-30 | Design system | feat(design): pages update the moment an order changes | apps/admin, apps/restaurant, packages/web |
| 25 | `4968e54` | 2026-12-30 | Design system | design(design): grey shapes while a page loads | packages/web |
| 26 | `4418a05` | 2026-12-30 | Design system | feat(design): charts for expected orders and busy hours, and points in words | packages/web |
| 27 | `ec68ce7` | 2026-12-30 | Design system | feat(design): a conversation panel for the assistants | packages/web |
| 28 | `d902e56` | 2026-12-30 | Design system | design(design): group long menus | packages/web |
| 29 | `ce71c78` | 2026-12-30 | Restaurant | feat(restaurant): insights page with forecast, trends, themes and an assistant | apps/restaurant |
| 30 | `b140887` | 2026-12-30 | Office | feat(admin): insights page with unusual days, slow steps and an assistant | apps/admin |
| 31 | `2781128` | 2026-12-30 | Office | feat(admin): answer complaints with everything about the order at hand | apps/admin |
| 32 | `ec2ca81` | 2026-12-30 | Office | feat(admin): check applications before an account exists | apps/admin, apps/restaurant, packages/web |
| 33 | `748aa24` | 2026-12-30 | Office | feat(admin): show whether AI is on and how much it is used | apps/admin |
| 34 | `3fd343f` | 2026-12-30 | Office | fix(admin): page size of complaints has its own name | apps/admin |
| 35 | `591b023` | 2026-12-30 | Platform | feat(db): demo city with ten weeks of orders and licensed photos | apps/api, docs, package.json |
| 36 | `d305272` | 2026-12-30 | Quality | fix(api): measure how fast a restaurant answers a cash order from when it was placed | apps/api |
| 37 | `3d75f0b` | 2026-12-30 | Quality | fix(api): built-in summaries tell good news from things to do, with dates in words | apps/api |
| 38 | `416f721` | 2026-12-30 | Customer app | refactor(customer): move the rules of a cart into shared code | apps/customer, packages/mobile |
| 39 | `c0b0913` | 2026-12-30 | Platform | feat(api): popular dishes, and back to the website after paying | apps/api |
| 40 | `0babd65` | 2026-12-30 | Customer website | feat(web): sign-in that lets visitors look around first | packages/web |
| 41 | `465e182` | 2026-12-30 | Customer app | refactor(customer): share legal texts and questions with the website | apps/customer, packages/mobile |
| 42 | `edeaa85` | 2026-12-30 | Customer website | feat(web): set up the customer website: data, cart and opening times | apps/web |
| 43 | `f465569` | 2026-12-30 | Customer website | design(web): sky, skyline, cards and layout of the website | apps/web |
| 44 | `37402e1` | 2026-12-30 | Customer website | feat(web): start page with a live search through real menus | apps/web |
| 45 | `6f86be8` | 2026-12-30 | Customer website | feat(web): find restaurants and dishes by wish, kind and filters | apps/web |
| 46 | `5c24b96` | 2026-12-30 | Customer website | feat(web): restaurant page with the order next to the menu | apps/web |
| 47 | `331701b` | 2026-12-30 | Customer website | feat(web): checkout with addresses, promo codes and two ways to pay | apps/web |
| 48 | `83c47ef` | 2026-12-30 | Customer website | feat(web): follow an order live, cancel, rate, complain and order again | apps/web |
| 49 | `9849207` | 2026-12-30 | Customer website | feat(web): own page with spending habits, addresses and answers | apps/web |
| 50 | `e5d7995` | 2026-12-30 | Customer website | feat(web): ask the food assistant | apps/web |
| 51 | `a15be11` | 2026-12-30 | Customer website | feat(web): restaurants and riders can apply | apps/web |
| 52 | `8f1b6e7` | 2026-12-30 | Customer website | feat(web): sign up, help and legal pages, and all routes | apps/web |
| 53 | `d5d8928` | 2026-12-30 | Customer website | chore(web): start, check, build and host the website with everything else | .github, package.json, render.yaml, scripts |
| 54 | `d01d7e3` | 2026-12-30 | Quality | fix(api): own taste weighs more than popularity in suggestions | apps/api |
| 55 | `8b21908` | 2026-12-30 | Customer app | feat(customer): read again by itself when the network drops out | packages/mobile |
| 56 | `d5ee760` | 2026-12-30 | Customer app | feat(customer): dish cards and calls for search, suggestions, habits and help | apps/customer, packages/mobile |
| 57 | `8d2a81b` | 2026-12-30 | Customer app | feat(customer): search dishes in plain words | apps/customer |
| 58 | `b93a1e3` | 2026-12-30 | Customer app | feat(customer): ask the food assistant | apps/customer |
| 59 | `d7ecdb2` | 2026-12-30 | Customer app | feat(customer): dishes for you on the home page | apps/customer |
| 60 | `91d8993` | 2026-12-30 | Customer app | feat(customer): see own habits: spending, kinds of food and usual time | apps/customer |
| 61 | `c0ace9f` | 2026-12-30 | Customer app | feat(customer): say what went wrong with an order and read the answer | apps/customer |
| 62 | `e2ee92e` | 2026-12-30 | Customer app | feat(customer): welcome pages before the first sign-in | apps/customer |
| 63 | `0fe308f` | 2026-12-30 | Rider | feat(rider): best delivery first, and skipping one | apps/rider |
| 64 | `e037ce2` | 2026-12-30 | Rider | feat(rider): own statistics and the busiest hours of the city | apps/rider |
| 65 | `0397614` | 2026-12-30 | Customer website | fix(web): one dish is not "1 dishes" for screen readers | apps/web |
| 66 | `6777415` | 2026-12-30 | Customer website | test(web): rules of the cart | apps/web |
| 67 | `56e632b` | 2026-12-30 | Customer website | test(web): the assistant shows text only and says who wrote it | apps/web |
| 68 | `0d049af` | 2026-12-30 | Customer website | test(web): ordering as a visitor, signing in and staying on this website | apps/web |
| 69 | `88bba0f` | 2026-12-30 | Customer website | chore(web): run the component tests with npm test and on GitHub | .github, package.json |
| 70 | `ffa378b` | 2026-12-30 | Design system | fix(design): readable delivery promise in the dark theme, and tables that scroll by keyboard | apps/admin, apps/restaurant, packages/web |
| 71 | `1c8d4e6` | 2026-12-30 | Quality | perf(api): count days first and read the city's menu once for everybody | apps/api |
| 72 | `95845c7` | 2026-12-30 | Customer website | fix(web): retrying a checkout after a lost answer never orders twice | apps/customer, apps/web |
| 73 | `d296d64` | 2026-12-30 | Quality | fix(api): people, minutes and kilometres are not prices | apps/api |
| 74 | `7bf3b6e` | 2026-12-30 | Quality | security(api): clean up open lines whoever ends them, and limit them per person | apps/api |
| 75 | `d7bd2df` | 2026-12-30 | Quality | security(api): remove applications and complaints together with an account | apps/api |
| 76 | `77f00b1` | 2026-12-30 | Rider | fix(rider): a skipped delivery comes back after a quarter of an hour | apps/api |
| 77 | `37ab73c` | 2026-12-30 | Quality | fix(api): search looks at all matching dishes before it chooses the best | apps/api |
| 78 | `a040975` | 2026-12-30 | Office | fix(admin): the first password cannot be closed by accident | apps/admin, packages/web |
| 79 | `3005190` | 2026-12-30 | AI | fix(ai): long conversations go on, and invented prices are caught in either order | apps/api, apps/customer, packages/web |
| 80 | `55c7c4d` | 2026-12-30 | Platform | feat(db): drawings of Ethiopian dishes for the demo city | apps/api, docs |
| 81 | `7def7ac` | 2026-12-30 | Customer website | feat(web): real screens of the apps on the start page | apps/web |
| 82 | `1e32ed9` | 2026-12-30 | Documents | docs(screenshots): sixteen screens of the website, apps and dashboards | docs |
| 83 | `3769c5d` | 2026-12-30 | Quality | test(api): smoke test covers visitors, assistants, insights and live updates | scripts |
| 84 | `d91a031` | 2026-12-30 | Quality | perf(api): load test measures the new pages too | scripts |
| 85 | `87b6b53` | 2026-12-30 | Customer website | fix(web): the cart is empty after leaving for the payment page | apps/web |
| 86 | `2e13b18` | 2026-12-30 | Rider | fix(rider): the terms name Ethiopia and Addis Ababa instead of blanks | apps/rider |
| 87 | `a374983` | 2026-12-30 | AI | docs(ai): what uses AI, its rules, its cost and how to switch it on | docs |
| 88 | `535ad47` | 2026-12-30 | Foundation | docs(api): all requests by who may use them | docs |
| 89 | `76cda96` | 2026-12-30 | Documents | docs(db): tables and how they belong together | docs |
| 90 | `8424bc9` | 2026-12-30 | Foundation | docs(env): every setting explained | LOCAL_DEVELOPMENT.md, docs |
| 91 | `edccfe3` | 2026-12-30 | Documents | docs(architecture): website, live updates, AI and the decisions behind them | docs |
| 92 | `0d58f75` | 2026-12-30 | Documents | docs(readme): present the project with its screens | README.md, docs |
| 93 | `f11605c` | 2026-12-30 | Design system | fix(design): the delivery minutes are readable in the dark theme | apps/restaurant |
| 94 | `ce94c05` | 2026-12-30 | Documents | docs(report): results, tests and open points of the smart platform | docs |
| 95 | `07c016c` | 2026-12-30 | Foundation | docs(roadmap): the smart platform is done, the release waits for the owner | docs |
| 96 | `6c8fa6f` | 2026-12-30 | Foundation | docs(log): every commit of the smart platform | docs |
| 97 | `7a487ec` | 2026-12-30 | Foundation | docs(log): say exactly which tests ran before a commit | docs, scripts |
| 98 | `a3c6cb2` | 2026-12-30 | Quality | test(api): the tests share the server's day, also just after midnight | apps/api, docs |
| 99 | `416fb0f` | 2026-12-31 | Quality | perf(api): search compares dishes by a few columns and reads only the best in full | apps/api |
| 100 | `383d7f7` | 2026-12-31 | Quality | test(api): load test searches by price and by words, at any hour | scripts |
| 101 | `6b145fa` | 2026-12-31 | Documents | docs(performance): faster search, and what the old row really measured | docs |
