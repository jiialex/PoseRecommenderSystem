import jwt from "jsonwebtoken";
import { prisma } from "./prisma";
const SECRET = process.env.JWT_SECRET || "dev-secret";
export const signToken = (u: { id: string; role: string }) =>
  jwt.sign({ sub: u.id, role: u.role }, SECRET, { expiresIn: "7d" });
export async function getUser(req: Request) {
  const h = req.headers.get("authorization") || "";
  const cookieToken = req.headers.get("cookie")
    ?.split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith("posely_token="))
    ?.slice("posely_token=".length);
  const token = h.startsWith("Bearer ") ? h.slice(7) : cookieToken;
  if (!token) return null;
  try {
    const p = jwt.verify(token, SECRET) as { sub: string };
    const u = await prisma.user.findUnique({ where: { id: p.sub } });
    return u && u.status === "ACTIVE" ? u : null;
  } catch { return null; }
}
