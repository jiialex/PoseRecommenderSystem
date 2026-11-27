import { prisma } from "@/lib/prisma"; import { ok, fail } from "@/lib/api-response"; import { getUser } from "@/lib/auth"; import { getEntitlement } from "@/lib/entitlement";
export async function GET(req: Request) {
  const u = await getUser(req); if (!u) return fail("Unauthorized", 401);
  const e = await getEntitlement(u.id);
  const poses = await prisma.pose.findMany({ where: { isPublished: true, ...(e.isPaid ? {} : { isPremium: false }) }, take: 50 });
  return ok(poses);
}
