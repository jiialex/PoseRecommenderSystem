import { getUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api-response";

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return fail("Unauthorized", 401);
  return ok({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });
}
