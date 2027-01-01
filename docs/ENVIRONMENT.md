# Settings of the environment

Copy `.env.example` to `.env` in the same folder. `.env` files are never committed. `npm run setup` does this for the API.

## API (`apps/api/.env`)

| Name | Needed | Meaning |
|---|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | On your computer | PostgreSQL. Put a password with `#` in double quotes |
| `DATABASE_URL`, `DB_SSL` | When hosted | Used instead of the `DB_` values |
| `DB_POOL` | No, 20 | Most connections kept open |
| `JWT_SECRET` | Yes | Signs logins. The setup makes one |
| `PORT` | No, 5000 | |
| `NODE_ENV` | When hosted | `production` switches off test accounts and long error messages |
| `ALLOWED_ORIGINS` | When hosted | Addresses of the three websites, with commas |
| `WEB_URL` | When hosted | Customer website. Chapa sends people back there |
| `PUBLIC_API_URL` | When hosted | This API as seen from the internet, for Chapa's messages |
| `TRUST_PROXY` | When hosted | `1` behind one proxy |
| `CHAPA_AUTH` | To take payments | Secret key from Chapa. Use a test key until launch |
| `CHAPA_WEBHOOK_SECRET` | No | Only for the unused multi-company module |
| `ANTHROPIC_API_KEY` | No | Switches the AI on, see [AI.md](AI.md) |
| `AI_MODEL`, `AI_DAILY_QUESTIONS`, `AI_DAILY_TOKENS` | No | Model and limits |
| `EXPO_ACCESS_TOKEN` | No | Only with "Enhanced push security" at Expo |
| `UPLOAD_DIR`, `MAX_FILE_SIZE`, `IMAGE_STORE` | No | Photos. `IMAGE_STORE=database` for hosts that lose files |
| `DELIVERY_FEE` | No, 25 | Rider pay until the office sets it under Settings |
| `APP_TIMEZONE` | No | Africa/Addis_Ababa |
| `ENABLE_SAAS` | No, false | Unused multi-company module |

## Websites (`apps/web`, `apps/admin`, `apps/restaurant`)
`VITE_API_URL`: address of the API ending in `/api`. Not needed on your computer. It becomes part of the page, so never put a secret in a `VITE_` value.

## Phone apps (`apps/customer`, `apps/rider`)
`EXPO_PUBLIC_API_URL`: same. The start scripts set it for you. It becomes part of the app, so the same rule holds.
