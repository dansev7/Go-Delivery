# Shared mobile code

Used by `apps/customer` and `apps/rider`. Metro bundles it straight from this folder (see each app's `metro.config.js`), and both import it as `@shared/…`. It has no dependencies of its own: they come from the app.

| File | What |
|---|---|
| `theme.ts` | Colours of both themes, fonts, text styles. The values are those of `packages/web/theme.css` |
| `themeMode.tsx` | Light, Dark or System: chosen, remembered, and taken from the account |
| `ui.tsx` | Components |
| `api.ts`, `useLoad.ts` | Calling the API and loading data for a screen |
| `time.ts`, `format.ts` | Times (standard and Ethiopian clock), birr, plurals |

Inter is under the SIL Open Font License, see `fonts/OFL.txt`. The files hold Latin letters only; Amharic is drawn in the phone's own Ethiopic typeface.
