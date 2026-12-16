import "server-only";
import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { getServerSession } from "next-auth";
import { verify } from "argon2";
import { createHash } from "node:crypto";
import { z } from "zod";
import { db } from "./db";
const credentials = z.object({ email: z.email().max(254).transform(v => v.trim().toLowerCase()), password: z.string().min(1).max(128) });
export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  useSecureCookies: process.env.NODE_ENV === "production",
  pages: { signIn: "/login" },
  providers: [Credentials({ name: "Correo y contraseña", credentials: { email: { type: "email" }, password: { type: "password" } },
    async authorize(raw) {
      if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) throw new Error("Configura AUTH_SECRET con al menos 32 caracteres.");
      const parsed = credentials.safeParse(raw);
      if (!parsed.success) return null;
      const { email, password } = parsed.data;
      const key = createHash("sha256").update(email).digest("hex");
      // Atomic PostgreSQL upsert avoids bypass through concurrent requests or instances.
      const rows = await db.$queryRaw<{ attempts: number }[]>`
        INSERT INTO "LoginBucket" ("key", "attempts", "expiresAt") VALUES (${key}, 1, NOW() + INTERVAL '15 minutes')
        ON CONFLICT ("key") DO UPDATE SET
          "attempts" = CASE WHEN "LoginBucket"."expiresAt" <= NOW() THEN 1 ELSE "LoginBucket"."attempts" + 1 END,
          "expiresAt" = CASE WHEN "LoginBucket"."expiresAt" <= NOW() THEN NOW() + INTERVAL '15 minutes' ELSE "LoginBucket"."expiresAt" END
        RETURNING "attempts"`;
      if (rows[0].attempts > 5) return null;
      const user = await db.user.findUnique({ where: { email } });
      // Dummy verification prevents skipping the expensive work for unknown accounts.
      const encoded = user?.passwordHash ?? "$argon2id$v=19$m=65536,t=3,p=1$c29tZXNhbHRmb3JkdW1teQ$7T8UxyJhoV9yrQX0HbeUWcze7U0TD7H9WRcG8RJqXwg";
      const valid = await verify(encoded, password).catch(() => false);
      if (!user?.active || !valid) return null;
      return { id: user.id, email: user.email, sessionVersion: user.sessionVersion };
    }
  })],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.version = (user as unknown as { sessionVersion: number }).sessionVersion;
      return token;
    },
    async session({ session, token }) {
      const user = token.sub ? await db.user.findUnique({ where: { id: token.sub }, select: { id: true, email: true, active: true, sessionVersion: true } }) : null;
      if (!user?.active || user.sessionVersion !== Number(token.version)) {
        delete session.user;
        session.expires = new Date(0).toISOString();
        return session;
      }
      session.user = { email: user.email, id: user.id, version: user.sessionVersion };
      return session;
    }
  }
};
export async function currentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const user = await db.user.findUnique({ where: { id: session.user.id } });
  return user?.active && user.sessionVersion === session.user.version ? user : null;
}
