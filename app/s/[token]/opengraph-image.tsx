import { prisma } from "@/lib/prisma";
import { renderOg, OG_SIZE } from "@/lib/share/og";

export const alt = "Sonho interpretado na Oniria";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const dream = /^[A-Za-z0-9_-]{8,32}$/.test(token) ? await prisma.dream.findUnique({ where: { shareToken: token }, select: { title: true, moonPhase: true } }) : null;
  return renderOg({
    kicker: dream?.moonPhase ? `Um sonho sonhado sob a ${dream.moonPhase}` : "Um sonho interpretado",
    title: dream?.title ?? "Sonho interpretado",
    footer: "Interprete o seu sonho na Oniria",
  });
}
