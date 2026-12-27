# Technology inventory

Checked 27 December 2026 with `npm outdated`, `npm audit` and the official Node.js release schedule.

| Technology | Installed | Latest stable | Support and security | Priority | Plan |
|---|---|---|---|---|---|
| Node.js | 22 (CI and setup) | 26 LTS | Maintenance only; ends 30 April 2027 | **High** | Test on 24 and 26, then raise the minimum |
| Vite | 8.4 | 8.4 | Current, no advisories | Done | Upgraded from 5.4 |
| Express | 4.22 | 5.3 | Supported, no advisories | Medium | Upgrade alone, with the full test suite |
| React (dashboards) | restaurant 19.3, admin 18.3 | 19.3 | Supported | Medium | Admin with its redesign |
| MUI | 6 | 9 | Two or more majors behind | Medium | Gone from the restaurant dashboard; admin next |
| Tailwind CSS (dashboards) | 3.4 | 4.3 | Older major | Medium | Gone from the restaurant dashboard; admin next |
| ESLint | restaurant 10, admin 9 | 10 | Supported | Low | Admin with its redesign |
| Expo SDK | 58.1 | 58.1 | Current; 3 moderate advisories in build tools | None | Follow Expo |
| React Native | 0.88 | 0.89 | The version Expo 58 requires | None | Moves with Expo |
| TypeScript | 6.0 | 7.1 | The version Expo 58 recommends | None | Moves with Expo |
| react-native-svg, lucide-react-native | 15.16, 1.96 | current for Expo 58 | No advisories | None | |
| react-native-webview | 14.0 | 17.2 | The version Expo 58 requires | None | Moves with Expo |
| PostgreSQL | 16 | n/a here | Supported until November 2028 | Low | None |
| pg | 8.23 | 8.23 | Current | None | |
| jsonwebtoken, bcrypt, cors | current | current | No advisories | None | |
| nodemon | 3.1 | 3.1 | 2 moderate advisories, development only | Low | Use `node --watch` |

Removed in this audit because no code used them: `@mui/x-data-grid`, `@mui/styled-engine-sc`, `styled-components`, `framer-motion`, `@heroicons/react`, `recharts`, `react-toastify`, `pg-hstore`. Replaced by built-ins: `uuid`, `body-parser`. Replaced by our own code in both mobile apps: `nativewind`, `@expo/vector-icons`, `react-native-reanimated`, `react-native-gesture-handler`.
