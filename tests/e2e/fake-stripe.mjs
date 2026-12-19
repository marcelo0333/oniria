// Servidor Stripe falso (apenas testes): clientes, Checkout (pago na hora), reembolsos, cancelamento.
// O app usa quando STRIPE_API_BASE=http://localhost:4020. GET /__refunds lista os reembolsos recebidos.
import http from "node:http";
import crypto from "node:crypto";

let n = 0;
const id = (p) => `${p}_fake_${Date.now().toString(36)}${(++n).toString(36)}`;
const sessions = new Map();
const refunds = [];

function parseForm(body) {
  const out = {};
  for (const [k, v] of new URLSearchParams(body)) {
    const path = k.replace(/\]/g, "").split("[");
    let o = out;
    path.forEach((key, i) => { if (i === path.length - 1) o[key] = v; else o = o[key] ??= {}; });
  }
  return out;
}

const json = (res, status, obj) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };
const redirect = (res, url) => { res.writeHead(303, { Location: url }); res.end(); };

// ── Modo demonstração (opcional; os testes e2e não usam) ──
// WEBHOOK_URL=http://localhost:3000/api/stripe/webhook  → envia webhooks assinados (whsec_test) de assinatura, como o Stripe real
// FAKE_CHECKOUT_PAGE=1                                   → mostra uma página de checkout simulada antes de aprovar
const WEBHOOK_URL = process.env.WEBHOOK_URL;
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? "whsec_test";
const CHECKOUT_PAGE = process.env.FAKE_CHECKOUT_PAGE === "1";
// PUBLIC_URL: endereço que o navegador usa para abrir o checkout (o IP do PC quando o app roda na rede local)
const SELF = process.env.PUBLIC_URL ?? `http://localhost:${process.env.PORT ?? 4020}`;
const pending = new Map();
const subscriptions = new Map();

async function sendWebhook(type, object) {
  const payload = JSON.stringify({ id: id("evt"), object: "event", api_version: "2026-09-30.endive", type, data: { object } });
  const t = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac("sha256", WEBHOOK_SECRET).update(`${t}.${payload}`).digest("hex");
  try {
    const r = await fetch(WEBHOOK_URL, { method: "POST", headers: { "stripe-signature": `t=${t},v1=${sig}`, "content-type": "application/json" }, body: payload });
    console.log(`webhook ${type} → ${r.status}`);
  } catch (e) { console.log(`webhook ${type} falhou: ${e.message}`); }
}

/** Cria a assinatura (trialing se houver teste grátis) e avisa o app por webhook, como o Stripe faz após o checkout. */
async function completeSubscription(sid, f) {
  const now = Math.floor(Date.now() / 1000);
  const trialDays = Number(f.subscription_data?.trial_period_days ?? 0);
  const end = now + (trialDays > 0 ? trialDays : 30) * 86400;
  const sub = {
    id: id("sub"), object: "subscription", customer: f.customer, status: trialDays > 0 ? "trialing" : "active",
    metadata: f.subscription_data?.metadata ?? f.metadata ?? {}, cancel_at_period_end: false, cancel_at: null,
    trial_end: trialDays > 0 ? end : null,
    items: { object: "list", data: [{ id: id("si"), price: { id: f.line_items?.["0"]?.price ?? "price_fake" }, current_period_end: end }] },
  };
  subscriptions.set(sub.id, sub);
  sessions.set(sid, { ...sessions.get(sid), subscription: sub.id });
  await sendWebhook("customer.subscription.created", sub);
  // sem teste grátis: cobra na hora, como o Stripe (fatura paga → receita no painel admin)
  if (trialDays === 0) {
    const yearly = /year|anual/i.test(String(f.line_items?.["0"]?.price ?? ""));
    await sendWebhook("invoice.paid", { id: id("in"), object: "invoice", customer: f.customer, amount_paid: yearly ? 23900 : 2990, status: "paid", status_transitions: { paid_at: now },
      parent: { subscription_details: { subscription: sub.id } }, payments: { data: [{ payment: { payment_intent: id("pi") } }] }, lines: { data: [{ pricing: { price_details: { price: f.line_items?.["0"]?.price ?? "price_fake" } } }] } });
  }
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function checkoutPage(sid, { form: f }) {
  const item = f.line_items?.["0"] ?? {};
  const name = item.price_data?.product_data?.name ?? (f.mode === "subscription" ? "Oniria — Plano Místico (assinatura)" : "Oniria");
  const amount = item.price_data?.unit_amount ? `R$ ${(Number(item.price_data.unit_amount) / 100).toFixed(2).replace(".", ",")}` : null;
  const trial = Number(f.subscription_data?.trial_period_days ?? 0);
  const detail = f.mode === "subscription" ? (trial > 0 ? `${trial} dias grátis, depois cobrança mensal (preço ${esc(item.price)})` : `cobrança recorrente (preço ${esc(item.price)})`) : "pagamento único · Pix ou cartão";
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Checkout simulado</title>
<style>body{font-family:system-ui,sans-serif;background:#f6f7fb;margin:0;display:grid;place-items:center;min-height:100vh;color:#1a1a2e}
.card{background:#fff;border-radius:16px;box-shadow:0 10px 40px #0001;padding:32px;max-width:420px;width:calc(100% - 32px)}
.tag{display:inline-block;background:#fff3cd;color:#8a6100;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:600}
h1{font-size:20px;margin:16px 0 4px}.amt{font-size:32px;font-weight:700;margin:12px 0}.muted{color:#667;font-size:14px}
.field{border:1px solid #dde;border-radius:8px;padding:12px;margin:16px 0 0;color:#889;font-size:14px}
button{width:100%;border:0;border-radius:10px;padding:14px;font-size:16px;font-weight:600;cursor:pointer;margin-top:12px}
.pay{background:#635bff;color:#fff}.cancel{background:transparent;color:#667}</style>
<div class="card"><span class="tag">Stripe SIMULADO · ambiente local</span>
<h1>${esc(name)}</h1>${amount ? `<div class="amt">${amount}</div>` : ""}<div class="muted">${esc(detail)}</div>
<div class="field">💳 4242 4242 4242 4242 · 12/34 · 123 (cartão de teste — nada é cobrado)</div>
<form method="post" action="/checkout/${sid}/pay"><button class="pay">${f.mode === "subscription" && trial > 0 ? "Iniciar teste grátis" : "Pagar"}</button></form>
<form method="post" action="/checkout/${sid}/cancel"><button class="cancel">Cancelar e voltar</button></form></div></html>`;
}

http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const url = new URL(req.url, "http://x");
    const p = url.pathname;
    const f = parseForm(body);
    if (req.method === "POST" && p === "/v1/customers") return json(res, 200, { id: id("cus"), object: "customer", email: f.email });
    if (req.method === "POST" && p === "/v1/checkout/sessions") {
      const sid = id("cs");
      const s = { id: sid, object: "checkout.session", mode: f.mode, payment_status: "paid", status: "complete", payment_intent: f.mode === "payment" ? id("pi") : null, metadata: f.metadata ?? {}, customer: f.customer };
      sessions.set(sid, s);
      const successUrl = String(f.success_url).replace("{CHECKOUT_SESSION_ID}", sid);
      if (CHECKOUT_PAGE) {
        // modo demonstração: página de checkout simulada antes de aprovar
        pending.set(sid, { form: f, successUrl, cancelUrl: String(f.cancel_url ?? successUrl) });
        return json(res, 200, { ...s, payment_status: "unpaid", status: "open", url: `${SELF}/checkout/${sid}` });
      }
      if (WEBHOOK_URL && f.mode === "subscription") completeSubscription(sid, f);
      // simula o pagamento aprovado: o "checkout" devolve direto para a success_url
      return json(res, 200, { ...s, url: successUrl });
    }
    if (req.method === "GET" && p.startsWith("/checkout/")) {
      const sid = p.split("/").pop();
      const pend = pending.get(sid);
      if (!pend) { res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" }); return res.end("Sessão de checkout não encontrada (ou já paga)."); }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(checkoutPage(sid, pend));
    }
    if (req.method === "POST" && p.startsWith("/checkout/")) {
      const [, , sid, action] = p.split("/");
      const pend = pending.get(sid);
      if (!pend) { res.writeHead(404); return res.end(); }
      pending.delete(sid);
      if (action === "pay" && pend.form.mode === "subscription" && WEBHOOK_URL) return completeSubscription(sid, pend.form).then(() => redirect(res, pend.successUrl));
      if (action !== "pay") sessions.delete(sid);
      return redirect(res, action === "pay" ? pend.successUrl : pend.cancelUrl);
    }
    if (req.method === "GET" && p.startsWith("/v1/subscriptions/")) {
      const sub = subscriptions.get(p.split("/").pop());
      return sub ? json(res, 200, sub) : json(res, 404, { error: { type: "invalid_request_error", message: "No such subscription" } });
    }
    if (req.method === "POST" && p === "/v1/billing_portal/sessions") return json(res, 200, { id: id("bps"), object: "billing_portal.session", url: String(f.return_url) });
    if (req.method === "GET" && p.startsWith("/v1/checkout/sessions/")) {
      const s = sessions.get(p.split("/").pop());
      return s ? json(res, 200, s) : json(res, 404, { error: { type: "invalid_request_error", message: "No such session" } });
    }
    if (req.method === "POST" && p === "/v1/refunds") {
      const r = { id: id("re"), object: "refund", status: "succeeded", payment_intent: f.payment_intent, metadata: f.metadata ?? {} };
      refunds.push(r);
      return json(res, 200, r);
    }
    if (req.method === "GET" && p === "/v1/payment_intents") {
      const now = Math.floor(Date.now() / 1000);
      return json(res, 200, { object: "list", has_more: false, data: [
        { id: "pi_avulsa_x", object: "payment_intent", status: "succeeded", created: now - 30, metadata: { purchaseId: "x" } },
        { id: "pi_sub_first", object: "payment_intent", status: "succeeded", created: now - 120, metadata: {} },
      ] });
    }
    if (req.method === "DELETE" && p.startsWith("/v1/subscriptions/")) {
      const subId = p.split("/").pop();
      const sub = { ...(subscriptions.get(subId) ?? { id: subId, object: "subscription", items: { object: "list", data: [] } }), status: "canceled" };
      subscriptions.set(subId, sub);
      if (WEBHOOK_URL && sub.customer) setTimeout(() => sendWebhook("customer.subscription.deleted", sub), 200);
      return json(res, 200, sub);
    }
    if (req.method === "GET" && p === "/__refunds") return json(res, 200, refunds);
    json(res, 404, { error: { type: "invalid_request_error", message: `fake-stripe: rota não simulada ${req.method} ${p}` } });
  });
}).listen(Number(process.env.PORT ?? 4020), () => console.log("fake stripe em", process.env.PORT ?? 4020));
