# Working on Go Delivery

## Before you start
Follow [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md), then read [the architecture](docs/ARCHITECTURE_OVERVIEW.md). Known problems and plans are in `docs`.

## Commits
One finished change per commit, tested, in the form `type(scope): what it does`.

Types: `feat`, `fix`, `refactor`, `style`, `design`, `perf`, `security`, `test`, `docs`, `chore`. Scopes: `api`, `ai`, `web`, `customer`, `rider`, `restaurant`, `admin`, `design`, `db`, `docs`.

Never commit `.env` files, keys or real customer data. Never rewrite history that is on GitHub.

## Rules for the code
- **Server first.** Prices, permissions and states are decided by the API. A hidden button is not protection.
- **Layers.** `routes` name who may call, `controllers` read and answer, `services` hold the rules, `queries` hold the SQL.
- **Database.** Only add, in a new file in `apps/api/migrations`, safe to run twice, and listed in `setup-db.js`.
- **Shared code** lives in `packages`. Copying a component into a second app means it belongs there.
- **Every page** has a loading, an empty and an error state, works at 390 pixels wide and with the keyboard.
- **AI** never invents: it may only speak about records the server gave it, and everything works without it.
- **Words** are short and plain. A button says what it does.

## Before you push
```bash
npm test
```
```bash
npm run check
```
