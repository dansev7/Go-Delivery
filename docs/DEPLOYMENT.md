# Putting Go Delivery online

[Render](https://render.com) runs the API and the three websites, and [Neon](https://neon.com) holds the database. `render.yaml` in the project tells Render what to do. Prices were checked on 28 December 2026.

| | Trial | Real orders |
|---|---|---|
| API on Render | Free. Sleeps after 15 minutes without visitors, then needs about a minute to wake | $7 a month, always on |
| Three websites on Render | Free | Free |
| AI, only with a key | About $1.50 a day at most with the default limits | Same, or raise the limits |
| Database on Neon | Free: 1 GB, and about 400 hours a month | Pay for what is used, about $10 to $20 a month if it runs all day |
| Going back in time after a mistake | 6 hours | Longer, see Neon's plans |

**Do not take real orders on the free plans.** The free database runs about 13 hours a day on average; when the hours are used up it stops until the next month, and then nothing works. An open restaurant dashboard keeps it running.

## 1. Database
1. Create an account at Neon and a project: Postgres **16**, region **Frankfurt**.
2. Press Connect, switch **connection pooling off**, and copy the address (`postgresql://...`). It contains the password: keep it private.

## 2. API and websites
1. Create an account at Render with your GitHub account.
2. Choose New, Blueprint, and pick this repository with the branch `main`.
3. Render asks for these values:

| Name | Value |
|---|---|
| `DATABASE_URL` | The address from Neon |
| `CHAPA_AUTH` | Your Chapa **test** secret key |
| `PUBLIC_API_URL` | `https://go-delivery-api.onrender.com/api` |
| `WEB_URL` | `https://go-delivery.onrender.com` |
| `ANTHROPIC_API_KEY` | Your key, or leave it empty: then the assistants use built-in answers. See [AI.md](AI.md) |
| `ALLOWED_ORIGINS` | `https://go-delivery.onrender.com,https://go-delivery-admin.onrender.com,https://go-delivery-restaurant.onrender.com` |
| `VITE_API_URL` (three times) | `https://go-delivery-api.onrender.com/api` |

4. When all four are running, compare their addresses with the table. If a name was taken, Render adds a few letters: correct the values under Environment and deploy them again.
5. In the API's log, the line "First visitor counted as" must start with the same address twice. If not, raise `TRUST_PROXY` by one until it does. Otherwise all visitors share one limit for wrong passwords.

## 3. Your administrator
On your computer, in PowerShell, with the address from Neon:

```powershell
$env:DATABASE_URL = "postgresql://..."
npm --prefix apps/api run create-admin -- you@example.com "A-Long-Password1" "Your Name"
Remove-Item Env:DATABASE_URL
```

Then sign in to the admin dashboard. Do not run the `seed` or `demo` script on the hosted database: it creates test accounts with a known password.

## 4. Backups
Once a day, and before every update, on your computer:

```powershell
node scripts/backup.mjs --hosted
```

It asks for the Neon address and saves a file in `backups/`, photos included. The file holds customers' personal data: keep it private, and keep a second copy somewhere else. To check a backup, restore it into an empty local database:

```powershell
createdb -U postgres go_delivery_check
pg_restore -U postgres --no-owner -d go_delivery_check backups/<file>.dump
```

## Before real orders
- [ ] Commission, delivery fee, rider pay and cash decided under Settings in the admin dashboard
- [ ] Paid plans for the API and the database
- [ ] A payment and a refund tried with the Chapa test key, then the live key in `CHAPA_AUTH`
- [ ] Chapa's webhook set to `https://<your API>/api/chapa/webhook`
- [ ] A payment on the website, including the way back from Chapa
- [ ] If AI is on: a spending limit at Anthropic, and the questions in [AI.md](AI.md) tried
- [ ] Both apps tried on a phone against the hosted API
- [ ] A backup restored once
- [ ] The open points in [KNOWN_ISSUES.md](KNOWN_ISSUES.md)
