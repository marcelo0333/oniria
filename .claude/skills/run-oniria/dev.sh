#!/usr/bin/env bash
# Sobe o Oniria em modo dev com os serviços FALSOS do próprio projeto (tests/e2e/):
#   - fake-gemini.mjs (:4010): textos fixos de exemplo no lugar da IA (não é modelo nenhum, só um HTTP com respostas prontas)
#   - fake-stripe.mjs (:4020): página de checkout SIMULADA (:4020/checkout/...) + webhooks assinados de assinatura, reembolsos e cancelamento
# Fica em primeiro plano: rode em background e espere /api/health.
#   bash .claude/skills/run-oniria/dev.sh          # sobe tudo (app em :3000)
#   bash .claude/skills/run-oniria/dev.sh stop     # derruba app + workers + fakes (TODOS os node do projeto)
#   REAL_AI=1 bash .claude/skills/run-oniria/dev.sh  # usa a GOOGLE_GENAI_API_KEY real do .env
#   REAL_STRIPE=1 bash ...                         # usa as chaves Stripe do .env
#   LAN=1 bash ...                                 # build de produção aberto na rede local (celulares no mesmo Wi-Fi)
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$ROOT"
LOG_DIR="${LOG_DIR:-${TMPDIR:-/tmp}/oniria}"
mkdir -p "$LOG_DIR"

stop_all() {
  if [ "${OS:-}" = "Windows_NT" ]; then
    # Matar só o processo da porta NÃO basta: o Turbopack deixa workers postcss órfãos (~80 MB cada).
    powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { \$_.CommandLine -match '[\\\\/]oniria[\\\\/]|tests/e2e/fake-' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force -EA 0 }; 'node do projeto restantes: ' + @(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { \$_.CommandLine -match '[\\\\/]oniria[\\\\/]|tests/e2e/fake-' }).Count"
  else
    pkill -f "$ROOT/node_modules/.*next" ; pkill -f "tests/e2e/fake-" ; true
  fi
}
if [ "${1:-}" = "stop" ]; then stop_all; exit 0; fi

# Na rede local o navegador dos celulares precisa do IP do PC, não de "localhost".
HOST="localhost"
if [ "${LAN:-}" = "1" ]; then
  HOST="${LAN_IP:-$(powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 -PrefixOrigin Dhcp | Select-Object -First 1).IPAddress" | tr -d '\r')}"
  export APP_URL="http://$HOST:3000"
fi

PIDS=()
if [ "${REAL_AI:-}" != "1" ]; then
  PORT=4010 node tests/e2e/fake-gemini.mjs > "$LOG_DIR/fake-gemini.log" 2>&1 & PIDS+=($!)
  export GEMINI_BASE_URL=http://localhost:4010 POLLINATIONS_BASE_URL=http://localhost:4010 GOOGLE_GENAI_API_KEY=fake-key
fi
if [ "${REAL_STRIPE:-}" != "1" ]; then
  PORT=4020 PUBLIC_URL="http://$HOST:4020" WEBHOOK_URL=http://localhost:3000/api/stripe/webhook FAKE_CHECKOUT_PAGE=1 node tests/e2e/fake-stripe.mjs > "$LOG_DIR/fake-stripe.log" 2>&1 & PIDS+=($!)
  export STRIPE_API_BASE=http://localhost:4020 STRIPE_SECRET_KEY=sk_test_x STRIPE_WEBHOOK_SECRET=whsec_test \
         STRIPE_PRICE_MISTICO_MONTHLY=price_mistico_m STRIPE_PRICE_MISTICO_YEARLY=price_mistico_y
fi
[ ${#PIDS[@]} -gt 0 ] && trap 'kill ${PIDS[*]} 2>/dev/null' EXIT
export EMAIL_LOG_TO_CONSOLE=1
echo "logs: $LOG_DIR/dev.log"
# `npm run dev` (e não `npx next dev | tee`): com npx+tee o Turbopack no Windows passou a falhar em
# "Can't resolve 'tailwindcss' in 'D:\projeto'" e abriu ~140 workers (10 GB de RAM).
if [ "${LAN:-}" = "1" ]; then
  # Build de produção: as páginas abrem rápido no celular (o modo dev compila cada página na primeira visita).
  echo "rede local: $APP_URL"
  npm run build > "$LOG_DIR/build.log" 2>&1 || { echo "build falhou: $LOG_DIR/build.log"; exit 1; }
  npm run start -- -H 0.0.0.0 > "$LOG_DIR/dev.log" 2>&1
else
  npm run dev > "$LOG_DIR/dev.log" 2>&1
fi
