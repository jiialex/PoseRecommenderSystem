import { z } from "zod"; import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma"; import { ok, fail } from "@/lib/api-response"; import { signToken } from "@/lib/auth";
const S = z.object({ email: z.string().email(), password: z.string().min(8), fullName: z.string().max(100).optional() });
export async function POST(req: Request) {
  const b = S.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail("Invalid input", 400, b.error.flatten());
  const email = b.data.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email } })) return fail("Email already registered", 409);
  const user = await prisma.user.create({ data: { email, fullName: b.data.fullName ?? "", passwordHash: await bcrypt.hash(b.data.password, 12) } });
  const token = signToken(user);
  const response = ok({ token, user: { id: user.id, email, role: user.role } }, 201);
  response.cookies.set("posely_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
