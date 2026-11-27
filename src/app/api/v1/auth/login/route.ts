import { z } from "zod"; import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma"; import { ok, fail } from "@/lib/api-response"; import { signToken } from "@/lib/auth";
const S = z.object({ email: z.string().email(), password: z.string().min(1) });
export async function POST(req: Request) {
  const b = S.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail("Invalid input", 400);
  const user = await prisma.user.findUnique({ where: { email: b.data.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(b.data.password, user.passwordHash))) return fail("Invalid credentials", 401);
  return ok({ accessToken: signToken(user), user: { id: user.id, email: user.email, role: user.role } });
}
