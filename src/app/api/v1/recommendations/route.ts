import { z } from "zod";
import { prisma } from "@/lib/prisma"; import { ok, fail } from "@/lib/api-response"; import { getUser } from "@/lib/auth";
import { getEntitlement } from "@/lib/entitlement"; import { scorePose } from "@/lib/scoring";
const S = z.object({ occasion: z.string().optional(), outfitType: z.string().optional(), mood: z.string().optional(),
  location: z.string().optional(), style: z.string().optional(), genderCategory: z.string().optional(),
  peopleCount: z.number().int().min(1).max(20).default(1) });
export async function POST(req: Request) {
  const u = await getUser(req); if (!u) return fail("Unauthorized", 401);
  const b = S.safeParse(await req.json().catch(() => null)); if (!b.success) return fail("Invalid input", 400, b.error.flatten());
  const ent = await getEntitlement(u.id);
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const used = await prisma.recommendation.count({ where: { userId: u.id, createdAt: { gte: start } } });
  if (used >= ent.quotas.dailyRecommendations) return fail("Daily recommendation limit reached. Upgrade to Premium.", 429);
  const n = b.data.peopleCount;
  const poses = await prisma.pose.findMany({ where: { isPublished: true, minPeople: { lte: n }, maxPeople: { gte: n }, ...(ent.isPaid ? {} : { isPremium: false }) } });
  const ranked = poses.map(p => ({ p, ...scorePose(p, b.data) })).sort((a, b) => b.score - a.score).slice(0, 9);
  const rec = await prisma.recommendation.create({ data: { userId: u.id, preferences: JSON.stringify(b.data),
    items: { create: ranked.map((r, i) => ({ poseId: r.p.id, rank: i + 1, score: r.score, reason: r.reason, isAlternative: i >= 6 })) } } });
  return ok({ id: rec.id, results: ranked.map((r, i) => ({ pose: r.p, score: r.score, reason: r.reason, isAlternative: i >= 6 })) }, 201);
}
