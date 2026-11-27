import jwt from "jsonwebtoken";
import { prisma } from "./prisma";
const SECRET = process.env.JWT_SECRET || "dev-secret";
export const signToken = (u: { id: string; role: string }) =>
  jwt.sign({ sub: u.id, role: u.role }, SECRET, { expiresIn: "7d" });
export async function getUser(req: Request) {
  const h = req.headers.get("authorization") || "";
  if (!h.startsWith("Bearer ")) return null;
  try {
    const p = jwt.verify(h.slice(7), SECRET) as { sub: string };
    const u = await prisma.user.findUnique({ where: { id: p.sub } });
    return u && u.status === "ACTIVE" ? u : null;
  } catch { return null; }
}
