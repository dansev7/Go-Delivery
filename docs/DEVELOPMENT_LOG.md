# Development log

Every change of the smart platform milestone, oldest first. Written by `node scripts/dev-log.mjs` from the Git history; do not edit it by hand.

Type checks and the tests of the changed part ran before a commit; the whole set ran several times and at the end. The results are in [FINAL_REPORT.md](FINAL_REPORT.md).

| # | Commit | Date | Phase | What | Where |
|---|---|---|---|---|---|
| 1 | `25a2f81` | 2026-12-30 | Foundation | docs(audit): compare the product with the vision of a complete platform | docs |
| 2 | `d9a7633` | 2026-12-30 | Foundation | docs(roadmap): plan the smart platform milestone | README.md, docs |
| 3 | `8079570` | 2026-12-30 | Foundation | chore(api): read .env with Node itself instead of dotenv | apps/api |
| 4 | `359f333` | 2026-12-30 | Foundation | chore(env): keep .env files out of Git and add examples | .gitignore, apps/admin, apps/customer, apps/restaurant and more |
| 5 | `2c829c6` | 2026-12-30 | Foundation | docs(standards): write down how we work and check every app with one command | CONTRIBUTING.md, package.json, scripts |
| 6 | `db57014` | 2026-12-30 | Foundation | docs(log): keep a development log made from the Git history | docs, scripts |
| 7 | `7dc5804` | 2026-12-30 | Platform | feat(api): understand food wishes written in plain words | apps/api |
| 8 | `82166e0` | 2026-12-30 | Platform | feat(api): open menus and food search to visitors without an account | apps/api |
| 9 | `9c3f263` | 2026-12-30 | Platform | feat(api): suggest dishes from a customer's own orders and show their habits | apps/api |
| 10 | `607fd77` | 2026-12-30 | AI | feat(ai): connect Claude on the server, with an honest built-in fallback | apps/api |
| 11 | `725af02` | 2026-12-30 | AI | feat(ai): limit questions per person and tokens per day, and remember answers | apps/api |
| 12 | `078affc` | 2026-12-30 | AI | feat(ai): food assistant that recommends only dishes on a menu | apps/api |
| 13 | `46b710b` | 2026-12-30 | Platform | feat(api): forecast orders and find themes in reviews | apps/api |
| 14 | `fac488e` | 2026-12-30 | Platform | feat(api): facts about a restaurant: trends per dish, busy hours, returning guests | apps/api |
| 15 | `9117559` | 2026-12-30 | AI | feat(ai): assistant and summary for restaurant managers | apps/api |
| 16 | `250fe73` | 2026-12-30 | Platform | feat(api): notice unusual days, slow steps and unreliable restaurants | apps/api |
| 17 | `a62093d` | 2026-12-30 | AI | feat(ai): assistant and summary for the office | apps/api |
| 18 | `a15d437` | 2026-12-30 | Platform | feat(api): complaints about an order, answered by the office | apps/api |
| 19 | `454778d` | 2026-12-30 | Platform | feat(api): applications of new restaurants and riders | apps/api |
| 20 | `5bcc136` | 2026-12-30 | Platform | feat(api): best delivery first, skipping, own statistics and arrival estimates | apps/api |
| 21 | `e3eac58` | 2026-12-30 | Platform | feat(api): tell open pages at once when an order changes | apps/api |
| 22 | `7cf79f7` | 2026-12-30 | Design system | design(design): colour tokens for a dark theme | apps/admin, apps/restaurant, packages/web |
| 23 | `e26d082` | 2026-12-30 | Design system | feat(design): choose light, dark or the setting of the computer | apps/admin, apps/restaurant, packages/web |
| 24 | `2a0b087` | 2026-12-30 | Design system | feat(design): pages update the moment an order changes | apps/admin, apps/restaurant, packages/web |
| 25 | `e04d99c` | 2026-12-30 | Design system | design(design): grey shapes while a page loads | packages/web |
| 26 | `168cd31` | 2026-12-30 | Design system | feat(design): charts for expected orders and busy hours, and points in words | packages/web |
| 27 | `87a536e` | 2026-12-30 | Design system | feat(design): a conversation panel for the assistants | packages/web |
| 28 | `e699c44` | 2026-12-30 | Design system | design(design): group long menus | packages/web |
| 29 | `3e80296` | 2026-12-30 | Restaurant | feat(restaurant): insights page with forecast, trends, themes and an assistant | apps/restaurant |
| 30 | `627e652` | 2026-12-30 | Office | feat(admin): insights page with unusual days, slow steps and an assistant | apps/admin |
| 31 | `3f318d1` | 2026-12-30 | Office | feat(admin): answer complaints with everything about the order at hand | apps/admin |
| 32 | `e71a565` | 2026-12-30 | Office | feat(admin): check applications before an account exists | apps/admin, apps/restaurant, packages/web |
| 33 | `4ca63f7` | 2026-12-30 | Office | feat(admin): show whether AI is on and how much it is used | apps/admin |
| 34 | `337a842` | 2026-12-30 | Office | fix(admin): page size of complaints has its own name | apps/admin |
| 35 | `cdb5e6a` | 2026-12-30 | Platform | feat(db): demo city with ten weeks of orders and licensed photos | apps/api, docs, package.json |
| 36 | `c0d73d7` | 2026-12-30 | Quality | fix(api): measure how fast a restaurant answers a cash order from when it was placed | apps/api |
| 37 | `36e0cda` | 2026-12-30 | Quality | fix(api): built-in summaries tell good news from things to do, with dates in words | apps/api |
| 38 | `efa8031` | 2026-12-30 | Customer app | refactor(customer): move the rules of a cart into shared code | apps/customer, packages/mobile |
| 39 | `94e4da3` | 2026-12-30 | Platform | feat(api): popular dishes, and back to the website after paying | apps/api |
| 40 | `89f1498` | 2026-12-30 | Customer website | feat(web): sign-in that lets visitors look around first | packages/web |
| 41 | `d413f0a` | 2026-12-30 | Customer app | refactor(customer): share legal texts and questions with the website | apps/customer, packages/mobile |
| 42 | `15a28fb` | 2026-12-30 | Customer website | feat(web): set up the customer website: data, cart and opening times | apps/web |
| 43 | `cc140c0` | 2026-12-30 | Customer website | design(web): sky, skyline, cards and layout of the website | apps/web |
| 44 | `e8fa5a5` | 2026-12-30 | Customer website | feat(web): start page with a live search through real menus | apps/web |
| 45 | `5a9d8e0` | 2026-12-30 | Customer website | feat(web): find restaurants and dishes by wish, kind and filters | apps/web |
| 46 | `4d007cc` | 2026-12-30 | Customer website | feat(web): restaurant page with the order next to the menu | apps/web |
| 47 | `f8c1705` | 2026-12-30 | Customer website | feat(web): checkout with addresses, promo codes and two ways to pay | apps/web |
| 48 | `9666eba` | 2026-12-30 | Customer website | feat(web): follow an order live, cancel, rate, complain and order again | apps/web |
| 49 | `61b27c0` | 2026-12-30 | Customer website | feat(web): own page with spending habits, addresses and answers | apps/web |
| 50 | `dc8baf8` | 2026-12-30 | Customer website | feat(web): ask the food assistant | apps/web |
| 51 | `c3e0250` | 2026-12-30 | Customer website | feat(web): restaurants and riders can apply | apps/web |
| 52 | `14fedfd` | 2026-12-30 | Customer website | feat(web): sign up, help and legal pages, and all routes | apps/web |
| 53 | `029f307` | 2026-12-30 | Customer website | chore(web): start, check, build and host the website with everything else | .github, package.json, render.yaml, scripts |
| 54 | `cf30b4f` | 2026-12-30 | Quality | fix(api): own taste weighs more than popularity in suggestions | apps/api |
| 55 | `2d6fa47` | 2026-12-30 | Customer app | feat(customer): read again by itself when the network drops out | packages/mobile |
| 56 | `2bd9842` | 2026-12-30 | Customer app | feat(customer): dish cards and calls for search, suggestions, habits and help | apps/customer, packages/mobile |
| 57 | `9d4812f` | 2026-12-30 | Customer app | feat(customer): search dishes in plain words | apps/customer |
| 58 | `426e3dd` | 2026-12-30 | Customer app | feat(customer): ask the food assistant | apps/customer |
| 59 | `9f9708a` | 2026-12-30 | Customer app | feat(customer): dishes for you on the home page | apps/customer |
| 60 | `147da23` | 2026-12-30 | Customer app | feat(customer): see own habits: spending, kinds of food and usual time | apps/customer |
| 61 | `fb2051a` | 2026-12-30 | Customer app | feat(customer): say what went wrong with an order and read the answer | apps/customer |
| 62 | `0673d34` | 2026-12-30 | Customer app | feat(customer): welcome pages before the first sign-in | apps/customer |
| 63 | `c1524d8` | 2026-12-30 | Rider | feat(rider): best delivery first, and skipping one | apps/rider |
| 64 | `b52e767` | 2026-12-30 | Rider | feat(rider): own statistics and the busiest hours of the city | apps/rider |
| 65 | `5d1f1f4` | 2026-12-30 | Customer website | fix(web): one dish is not "1 dishes" for screen readers | apps/web |
| 66 | `f7bbf58` | 2026-12-30 | Customer website | test(web): rules of the cart | apps/web |
| 67 | `5a82724` | 2026-12-30 | Customer website | test(web): the assistant shows text only and says who wrote it | apps/web |
| 68 | `23d3fbc` | 2026-12-30 | Customer website | test(web): ordering as a visitor, signing in and staying on this website | apps/web |
| 69 | `1cbe3de` | 2026-12-30 | Customer website | chore(web): run the component tests with npm test and on GitHub | .github, package.json |
| 70 | `dfc4625` | 2026-12-30 | Design system | fix(design): readable delivery promise in the dark theme, and tables that scroll by keyboard | apps/admin, apps/restaurant, packages/web |
| 71 | `f42868f` | 2026-12-30 | Quality | perf(api): count days first and read the city's menu once for everybody | apps/api |
| 72 | `44fb19a` | 2026-12-30 | Customer website | fix(web): retrying a checkout after a lost answer never orders twice | apps/customer, apps/web |
| 73 | `5a538a2` | 2026-12-30 | Quality | fix(api): people, minutes and kilometres are not prices | apps/api |
| 74 | `ae382ee` | 2026-12-30 | Quality | security(api): clean up open lines whoever ends them, and limit them per person | apps/api |
| 75 | `37b2aeb` | 2026-12-30 | Quality | security(api): remove applications and complaints together with an account | apps/api |
| 76 | `77d74ab` | 2026-12-30 | Rider | fix(rider): a skipped delivery comes back after a quarter of an hour | apps/api |
| 77 | `84dcaca` | 2026-12-30 | Quality | fix(api): search looks at all matching dishes before it chooses the best | apps/api |
| 78 | `9a02b96` | 2026-12-30 | Office | fix(admin): the first password cannot be closed by accident | apps/admin, packages/web |
| 79 | `c8b9fa8` | 2026-12-30 | AI | fix(ai): long conversations go on, and invented prices are caught in either order | apps/api, apps/customer, packages/web |
| 80 | `99a4f00` | 2026-12-30 | Platform | feat(db): drawings of Ethiopian dishes for the demo city | apps/api, docs |
| 81 | `1f3d481` | 2026-12-30 | Customer website | feat(web): real screens of the apps on the start page | apps/web |
| 82 | `070e571` | 2026-12-30 | Documents | docs(screenshots): sixteen screens of the website, apps and dashboards | docs |
| 83 | `e393dcd` | 2026-12-30 | Quality | test(api): smoke test covers visitors, assistants, insights and live updates | scripts |
| 84 | `92403c0` | 2026-12-30 | Quality | perf(api): load test measures the new pages too | scripts |
| 85 | `2fe6194` | 2026-12-30 | Customer website | fix(web): the cart is empty after leaving for the payment page | apps/web |
| 86 | `a4d8498` | 2026-12-30 | Rider | fix(rider): the terms name Ethiopia and Addis Ababa instead of blanks | apps/rider |
| 87 | `bd5dc1b` | 2026-12-30 | AI | docs(ai): what uses AI, its rules, its cost and how to switch it on | docs |
| 88 | `7641d68` | 2026-12-30 | Foundation | docs(api): all requests by who may use them | docs |
| 89 | `db5e335` | 2026-12-30 | Documents | docs(db): tables and how they belong together | docs |
| 90 | `390e17f` | 2026-12-30 | Foundation | docs(env): every setting explained | LOCAL_DEVELOPMENT.md, docs |
| 91 | `c15e9d6` | 2026-12-30 | Documents | docs(architecture): website, live updates, AI and the decisions behind them | docs |
| 92 | `698b632` | 2026-12-30 | Documents | docs(readme): present the project with its screens | README.md, docs |
| 93 | `e8985f1` | 2026-12-30 | Design system | fix(design): the delivery minutes are readable in the dark theme | apps/restaurant |
| 94 | `f89ddf2` | 2026-12-30 | Documents | docs(report): results, tests and open points of the smart platform | docs |
| 95 | `2a045d0` | 2026-12-30 | Foundation | docs(roadmap): the smart platform is done, the release waits for the owner | docs |
| 96 | `51ac9df` | 2026-12-30 | Foundation | docs(log): every commit of the smart platform | docs |
| 97 | `93e07d9` | 2026-12-30 | Foundation | docs(log): say exactly which tests ran before a commit | docs, scripts |
