import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + "." + scryptSync(password, salt, 64).toString("hex");
}
export function verifyPassword(password: string, hash: string) {
  const [salt, key] = hash.split(".");
  return timingSafeEqual(
    Buffer.from(key, "hex"),
    scryptSync(password, salt, 64),
  );
}
export async function currentUser() {
  const raw = (await cookies()).get("mm-session")?.value;
  if (!raw) return null;
  const session = await prisma.session.findUnique({
    where: { token: createHash("sha256").update(raw).digest("hex") },
    include: { user: true },
  });
  return session && session.expires > new Date() ? session.user : null;
}
export async function loginSession(userId: string) {
  const raw = randomBytes(32).toString("hex");
  await prisma.session.create({
    data: {
      token: createHash("sha256").update(raw).digest("hex"),
      userId,
      expires: new Date(Date.now() + 86400000),
    },
  });
  (await cookies()).set("mm-session", raw, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 86400,
  });
}
export async function logoutSession() {
  const jar = await cookies();
  const raw = jar.get("mm-session")?.value;
  if (raw)
    await prisma.session.deleteMany({
      where: { token: createHash("sha256").update(raw).digest("hex") },
    });
  jar.delete("mm-session");
}
