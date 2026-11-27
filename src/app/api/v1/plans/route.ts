import { prisma } from "@/lib/prisma"; import { ok } from "@/lib/api-response";
export async function GET() { return ok(await prisma.subscriptionPlan.findMany({ orderBy: { price: "asc" } })); }
