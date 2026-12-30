# Customer website

The public start page, restaurants, ordering, following an order, the food assistant and applications of restaurants and riders. Visitors can look at everything; an account is needed to order.

React and TypeScript, built with Vite. Start it from the repository root with `npm run shop` (http://localhost:5176) while the API runs, or with everything else through `npm run dev`; see [LOCAL_DEVELOPMENT.md](../../LOCAL_DEVELOPMENT.md).

| Folder | Holds |
|---|---|
| `src/pages` | One file per page |
| `src/parts` | Header, cards, dialogs and the skyline |
| `src/lib` | Calls to the API, the cart, favourites, opening times |
| `../../packages/web` | Design and code shared with the dashboards |
| `../../packages/mobile` | Times, amounts, cart rules and legal texts, the same as in the phone app |

`npm run lint`, `npm run typecheck` and `npm run build` check it.
