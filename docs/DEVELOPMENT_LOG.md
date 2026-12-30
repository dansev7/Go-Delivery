# Development log

Every change of the smart platform milestone, oldest first. Written by `node scripts/dev-log.mjs` from the Git history; do not edit it by hand.

Before each push all API tests, type checks, lint and builds ran; GitHub repeats them for every push. What was tested beyond that is in [FINAL_REPORT.md](FINAL_REPORT.md).

| # | Commit | Date | Phase | What | Where |
|---|---|---|---|---|---|
| 1 | `25a2f81` | 2026-12-30 | Foundation | docs(audit): compare the product with the vision of a complete platform | docs |
| 2 | `d9a7633` | 2026-12-30 | Foundation | docs(roadmap): plan the smart platform milestone | README.md, docs |
| 3 | `8079570` | 2026-12-30 | Foundation | chore(api): read .env with Node itself instead of dotenv | apps/api |
| 4 | `359f333` | 2026-12-30 | Foundation | chore(env): keep .env files out of Git and add examples | .gitignore, apps/admin, apps/customer, apps/restaurant and more |
| 5 | `2c829c6` | 2026-12-30 | Foundation | docs(standards): write down how we work and check every app with one command | CONTRIBUTING.md, package.json, scripts |
