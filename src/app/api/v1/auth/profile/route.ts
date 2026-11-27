import { z } from "zod";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fail, ok } from "@/lib/api-response";

const ProfileSchema = z.object({
  fullName: z.string().trim().max(100).optional(),
  displayName: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  bio: z.string().trim().max(500).optional(),
});

export async function PATCH(req: Request) {
  const user = await getUser(req);
  if (!user) return fail("Unauthorized", 401);
  const parsed = ProfileSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid input", 400, parsed.error.flatten());

  if (parsed.data.fullName !== undefined) {
    await prisma.user.update({
      where: { id: user.id },
      data: { fullName: parsed.data.fullName },
    });
  }

  const profile = await prisma.userProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      displayName: parsed.data.displayName ?? parsed.data.fullName ?? "",
      phone: parsed.data.phone ?? "",
      bio: parsed.data.bio ?? "",
    },
    update: {
      ...(parsed.data.displayName !== undefined ? { displayName: parsed.data.displayName } : {}),
      ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
      ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio } : {}),
    },
  });
  return ok(profile);
}
