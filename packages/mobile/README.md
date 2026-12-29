# Shared mobile code

Used by `apps/customer` and `apps/rider`. Metro bundles it straight from this folder (see each app's `metro.config.js`), and both import it as `@shared/…`. It has no dependencies of its own: they come from the app.

| File | What |
|---|---|
| `theme.ts` | Colours, fonts, text styles |
| `ui.tsx`, `art.tsx` | Components and drawings |
| `api.ts`, `useLoad.ts` | Calling the API and loading data for a screen |
| `time.ts`, `format.ts` | Times (standard and Ethiopian clock), birr, plurals |

Archivo is under the SIL Open Font License, see `fonts/OFL.txt`.
