import { z } from "zod";
import { prisma } from "@/lib/prisma"; import { ok, fail } from "@/lib/api-response"; import { getUser } from "@/lib/auth"; import { getEntitlement } from "@/lib/entitlement";
export async function GET(req: Request) {
  const u = await getUser(req); if (!u) return fail("Unauthorized", 401);
  return ok(await prisma.favorite.findMany({ where: { userId: u.id }, include: { pose: true } }));
}
export async function POST(req: Request) {
  const u = await getUser(req); if (!u) return fail("Unauthorized", 401);
  const b = z.object({ poseId: z.string() }).safeParse(await req.json().catch(() => null)); if (!b.success) return fail("Invalid input");
  const e = await getEntitlement(u.id);
  const count = await prisma.favorite.count({ where: { userId: u.id } });
  if (count >= e.quotas.maxFavorites) return fail("Favorites limit reached. Upgrade to Premium.", 403);
  const f = await prisma.favorite.upsert({ where: { userId_poseId: { userId: u.id, poseId: b.data.poseId } }, update: {}, create: { userId: u.id, poseId: b.data.poseId } });
  return ok(f, 201);
}
