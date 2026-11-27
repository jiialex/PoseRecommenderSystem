import { prisma } from "./prisma";
export type Quotas = { dailyRecommendations: number; maxFavorites: number; maxCollections: number };
export async function getEntitlement(userId: string) {
  const sub = await prisma.userSubscription.findFirst({
    where: { userId, status: "ACTIVE", expiresAt: { gt: new Date() } },
    include: { plan: true }, orderBy: { expiresAt: "desc" } });
  const plan = sub?.plan ?? (await prisma.subscriptionPlan.findUnique({ where: { code: "FREE" } }));
  const quotas: Quotas = plan ? JSON.parse(plan.quotas) : { dailyRecommendations: 5, maxFavorites: 20, maxCollections: 1 };
  return { code: plan?.code ?? "FREE", isPaid: !!sub && sub.plan.code !== "FREE", quotas };
}
