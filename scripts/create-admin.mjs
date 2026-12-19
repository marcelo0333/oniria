// Cria (ou promove) uma conta ADMIN. Uso:
//   node scripts/create-admin.mjs <email> [--nome "Seu Nome"] [--liberado]
//   ADMIN_PASSWORD="..." node scripts/create-admin.mjs ...   # senha definida por você (senão é gerada)
// --liberado: plano Místico ativo por 10 anos (sem Stripe) + 50 créditos de cada consulta avulsa.
//             Use só em ambiente local/teste — em produção o plano deve vir do Stripe.
// A senha gerada é gravada em .admin-local.txt (fora do git), nunca impressa no terminal.
import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import bcrypt from "bcrypt";
import pg from "pg";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const args = process.argv.slice(2);
const email = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--nome")?.toLowerCase();
const name = args.includes("--nome") ? args[args.indexOf("--nome") + 1] : "Administrador";
const full = args.includes("--liberado");
if (!email || !email.includes("@")) {
  console.error('uso: node scripts/create-admin.mjs <email> [--nome "Nome"] [--liberado]');
  process.exit(2);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString("base64url") + "7a";
const now = new Date();
const plan = full
  ? { plan: "MISTICO", subscriptionStatus: "active", currentPeriodEnd: new Date(Date.now() + 10 * 365 * 86400e3), cancelAtPeriodEnd: false, subscriptionPaidAt: now }
  : {};
const birth = full
  ? { birthDate: "1990-05-15", birthTime: "08:30", birthPlace: "São Paulo, Brasil", birthLat: -23.5505, birthLon: -46.6333, birthTz: "America/Sao_Paulo", sunSign: "touro" }
  : {};

try {
  const user = await prisma.user.upsert({
    where: { email },
    create: { email, name, password: await bcrypt.hash(password, 12), role: "ADMIN", emailVerifiedAt: now, termsAcceptedAt: now, ...plan, ...birth },
    update: { role: "ADMIN", emailVerifiedAt: now, ...plan, ...(process.env.ADMIN_PASSWORD ? { password: await bcrypt.hash(password, 12), tokenVersion: { increment: 1 } } : {}) },
  });
  if (full) {
    for (const kind of ["DREAM", "ASTRAL", "TAROT_THREE", "COMPATIBILITY", "NUMEROLOGY", "SOLAR_RETURN"]) {
      await prisma.creditBalance.upsert({ where: { userId_kind: { userId: user.id, kind } }, create: { userId: user.id, kind, balance: 50 }, update: { balance: 50 } });
    }
  }
  const created = user.createdAt.getTime() >= now.getTime() - 5000;
  if (created || process.env.ADMIN_PASSWORD) {
    fs.appendFileSync(".admin-local.txt", `${new Date().toISOString()}  ${email}  senha: ${password}\n`);
    console.log(`✔ ${created ? "conta criada" : "senha atualizada"}: ${email} (senha em .admin-local.txt)`);
  } else {
    console.log(`✔ ${email} promovido a ADMIN (senha mantida)`);
  }
  console.log(full ? "  plano Místico ativo até " + plan.currentPeriodEnd.toLocaleDateString("pt-BR") + " + 50 créditos de cada consulta" : "  plano inalterado");
} finally {
  await prisma.$disconnect();
  await pool.end();
}
