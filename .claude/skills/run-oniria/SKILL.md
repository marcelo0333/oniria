---
name: run-oniria
description: Run, start, test and drive the Oniria app (Next.js) locally — launch the dev server with fake AI/Stripe, take screenshots of any page, run the full UI audit (desktop + mobile), exercise purchase/subscription flows, create an admin account with everything unlocked. Use when asked to run, start, open, screenshot, test or check the Oniria UI.
---

Oniria = Next.js 16 (Turbopack) + Postgres. The agent path: start `dev.sh` (app + the project's own fake
Gemini/Stripe from `tests/e2e/`), then drive it with the Playwright scripts in this folder.
All paths are relative to the repo root. Verified on **Windows 11 + Git Bash + Docker Desktop**.

## Setup (once)

```bash
npm install                      # npm 11 may warn "install scripts not yet covered by allowScripts" — bcrypt/sharp/prisma still work
docker run -d --name oniria-db -e POSTGRES_USER=oniria -e POSTGRES_PASSWORD=oniria -e POSTGRES_DB=oniria \
  -p 5433:5432 -v oniria_pgdata:/var/lib/postgresql/data postgres:16-alpine   # 5433: a local Postgres may already own 5432
cp .env.example .env             # then set DATABASE_URL=postgresql://oniria:oniria@localhost:5433/oniria and a 32+ char SESSION_SECRET
npx prisma migrate deploy
node scripts/create-admin.mjs admin@oniria.local --nome "Admin" --liberado   # ADMIN + plano Místico 10 anos + 50 créditos; senha → .admin-local.txt (gitignored)
```

Later sessions: `docker start oniria-db`.

## Run (agent path)

Tell the user before starting it (it spawns the app plus two small fake servers). Start in background, wait for health:

```bash
bash .claude/skills/run-oniria/dev.sh            # Bash tool: run_in_background=true. Fakes on :4010 (IA) e :4020 (Stripe)
timeout 120 bash -c 'until curl -sf -m 5 localhost:3000/api/health >/dev/null; do sleep 1; done'
```

Drive it (screenshots go to `%TEMP%/oniria-shots/`, paths are printed):

| command | what it does |
|---|---|
| `node .claude/skills/run-oniria/audit.mjs` | every public + `/app/*` route, desktop 1366×768 and mobile 390×844, logged in as admin; flags JS errors, console errors, HTTP ≥400, horizontal overflow; full-page screenshots + `report.json` |
| `ONLY=/precos,/app/tarot node .claude/skills/run-oniria/audit.mjs` | same, only those routes |
| `node .claude/skills/run-oniria/flows.mjs admin` | dream → mapa astral → revolução solar → carta do dia → tarot 3 cartas → compat → numerologia → admin `/app/conteudo` (re-runnable) |
| `node .claude/skills/run-oniria/flows.mjs compra` | new free account → paywall → buy avulsa (simulated checkout page) → subscribe with trial → plan active via webhook |
| `node .claude/skills/run-oniria/flows.mjs descobrir` | visitor on mobile: `/descobrir` quiz → Sol, Lua and ascendant → signup carries the answers → retrato in the app |
| `node .claude/skills/run-oniria/driver.mjs flow` | signup → profile → first dream; saves session |
| `MSYS_NO_PATHCONV=1 node .claude/skills/run-oniria/driver.mjs shot /app/tarot` | screenshot one route with the saved session (`--anon` for logged out) |

Full-page screenshots show the fixed mobile nav mid-page and the starfield only at the top — that's how
fullPage capture works, not a bug. For real-looking views take viewport screenshots at scroll offsets.

Stop (kills app, Turbopack workers and fakes — `TaskStop` alone leaves orphans):

```bash
bash .claude/skills/run-oniria/dev.sh stop       # prints "node do projeto restantes: 0"
```

Real services instead of fakes: `REAL_AI=1` (uses `GOOGLE_GENAI_API_KEY` from `.env`), `REAL_STRIPE=1` (Stripe keys from `.env`; plan activation then needs `stripe listen --forward-to localhost:3000/api/stripe/webhook`).

## Run (human path)

`bash .claude/skills/run-oniria/dev.sh` → open http://localhost:3000, log in with `admin@oniria.local` (password in `.admin-local.txt`). Ctrl-C stops.

## Test

```bash
npx tsc --noEmit && npx eslint <files>
```

## Gotchas

- **RAM blow-up (~10 GB, ~140 `node` processes)**: Turbopack spawns a `.next/dev/build/postcss.js` worker per failed CSS compile. It happened when the server was started as `npx next dev | tee …` from a script: every compile failed with `Can't resolve 'tailwindcss' in 'D:\projeto'` (the parent folder) and the broken state persisted for later runs. `dev.sh` uses plain `npm run dev > log` (verified clean, 2–3 processes). If it happens: `dev.sh stop`, `rm -rf .next`, start again. Watch the process count, not just the port.
- **Never kill all `node.exe`** (VS Code/Claude Code are node too). `dev.sh stop` filters by command line (`\oniria\` or `tests/e2e/fake-`).
- **Git Bash rewrites `/route` arguments** into `D:/Program Files/Git/route`. Prefix with `MSYS_NO_PATHCONV=1`.
- **ESM scripts outside the repo** can't `import "D:/..."`; use `file:///D:/projeto/oniria/node_modules/playwright/index.mjs`.
- **Playwright browsers aren't downloaded**: the scripts use the installed Chrome (`channel: "chrome"`); `CHROMIUM_PATH` overrides. The repo's `tests/e2e/*.mjs` hardcode a Linux Chromium path — pass `CHROMIUM_PATH` there.
- **Fake AI output gets persisted**: horóscopos are cached per sign/day in the `Horoscope` table. After switching to real AI, clear today's rows (`DELETE FROM "Horoscope" WHERE date = '<YYYY-MM-DD>'`).
- **Server started with `LAN=1`**: the fake Stripe sends the buyer back to the LAN address, so run `flows.mjs` with `BASE_URL=http://<LAN-IP>:3000`; on `localhost` the login cookie is missing after checkout and the flow lands on `/entrar`.
- **Card spreads start face down** (tap to reveal): flows call `revealCards()` before buying and after paying.
- **Docker Desktop stopped** = Postgres on 5433 down (db tests fail, app 500s): start Docker Desktop, then `docker start oniria-db`.
- **Signup rate limit (5/h per IP)**: `flows.mjs`/`driver.mjs` clear the `RateLimit` table first (local DB only).
- **Subscription activates only by webhook.** The fake Stripe sends a signed `customer.subscription.created` only when started with `WEBHOOK_URL` (dev.sh does); `FAKE_CHECKOUT_PAGE=1` shows a simulated checkout at `:4020/checkout/<id>`. The e2e suite (`tests/e2e/run.sh`) doesn't set them and keeps the old instant-approve behaviour.
- The `python` command on this machine is the Microsoft Store stub: it hangs. Use node for scripting.

## Troubleshooting

- **`Unable to acquire lock at .next/dev/lock, is another instance of next dev running?`**: an orphan instance is alive → `dev.sh stop`.
- **`page.goto: Timeout 30000ms` on `/`** with `Can't resolve 'tailwindcss'` in `%TEMP%/oniria/dev.log`: see the RAM gotcha.
- **`Permission denied` guessing Postgres passwords**: don't; use the Docker DB on 5433.
- **Animações**: confira nos dois modos (`newContext({ reducedMotion: "reduce" })` e `"no-preference"`); muito Windows vem com as animações desligadas. Trocas de página e de passo levam ~1 s: espere o título novo antes de clicar, porque a tela antiga ainda está se apagando.
