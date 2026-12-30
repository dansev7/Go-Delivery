# Technology inventory

Checked 27 December 2026, the two newest rows on 30 December, with `npm outdated`, `npm audit` and the official Node.js release schedule.

| Technology | Installed | Latest stable | Support and security | Priority | Plan |
|---|---|---|---|---|---|
| Node.js | 22 and newer; the API is tested on 22, 24 and 26 | 26 LTS | 22 ends 30 April 2027 | Medium | Make 24 the minimum before then |
| Vite | 8.4 | 8.4 | Current, no advisories | Done | Upgraded from 5.4 |
| Express | 5.3 | 5.3 | Current | None | |
| React (websites) | 19.3 | 19.3 | Current | None | |
| ESLint | 10 | 10 | Current | None | |
| Expo SDK | 58.1 | 58.1 | Current; 3 moderate advisories in build tools | None | Follow Expo |
| React Native | 0.88 | 0.89 | The version Expo 58 requires | None | Moves with Expo |
| TypeScript | 6.0 | 7.1 | The version Expo 58 recommends | None | Moves with Expo |
| react-native-svg, lucide-react-native | 15.16, 1.96 | current for Expo 58 | No advisories | None | |
| react-native-webview | 14.0 | 17.2 | The version Expo 58 requires | None | Moves with Expo |
| PostgreSQL | 16 | n/a here | Supported until November 2028 | Low | None |
| pg | 8.23 | 8.23 | Current | None | |
| @anthropic-ai/sdk (API) | 1.25 | current | No advisories | None | Only used with a key |
| Vitest, Testing Library (website tests) | 5.1, 16.3 | current | No advisories; not part of the website | None | |
| jsonwebtoken, bcrypt, cors | current | current | No advisories | None | |

Removed in this audit because no code used them: `@mui/x-data-grid`, `@mui/styled-engine-sc`, `styled-components`, `framer-motion`, `@heroicons/react`, `recharts`, `react-toastify`, `pg-hstore`. Replaced by built-ins: `uuid`, `body-parser`. Replaced by our own code in both mobile apps: `nativewind`, `@expo/vector-icons`, `react-native-reanimated`, `react-native-gesture-handler`. Replaced by our own code in both dashboards: MUI, Emotion, Tailwind, Chart.js, `react-hook-form`.
