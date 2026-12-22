import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { getDatabase } from "@/lib/database";
import { verifyPassword } from "@/lib/auth/password";
import { allowLoginAttempt, recordFailedLogin, sessionLifetime, tokenHash } from "@/lib/auth/security";

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: sessionLifetime },
  trustHost: process.env.VERCEL === "1" || process.env.NODE_ENV !== "production" || process.env.AUTH_TRUST_HOST === "true",
  pages: { signIn: "/admin/login", error: "/admin/login" },
  providers: [
    Credentials({
      credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
      async authorize(raw, request) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        try {
          if (!await allowLoginAttempt(email, request)) return null;
          const admin = await getDatabase().administrator.findUnique({ where: { email } });
          const valid = await verifyPassword(password, admin?.passwordHash);
          if (!admin || !valid) { await recordFailedLogin(); return null; }
          return { id: admin.id, email: admin.email };
        } catch {
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      try {
        const db = getDatabase();
        if (user?.id) {
          const sessionKey = randomBytes(32).toString("base64url");
          await db.$transaction([
            db.authSession.create({ data: { tokenHash: tokenHash(sessionKey), administratorId: user.id,
              expiresAt: new Date(Date.now() + sessionLifetime * 1000) } }),
            db.auditLog.create({ data: { administratorId: user.id, action: "LOGIN_SUCCESS", resource: "authentication" } }),
          ]);
          token.sessionKey = sessionKey;
          token.sub = user.id;
        } else {
          if (!token.sub || typeof token.sessionKey !== "string") return null;
          const session = await db.authSession.findUnique({ where: { tokenHash: tokenHash(token.sessionKey) } });
          if (!session || session.administratorId !== token.sub || session.expiresAt <= new Date()) return null;
        }
        return token;
      } catch {
        return null;
      }
    },
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
  },
  events: {
    async signOut(message) {
      if (!("token" in message) || typeof message.token?.sessionKey !== "string") return;
      const db = getDatabase();
      await db.authSession.deleteMany({ where: { tokenHash: tokenHash(message.token.sessionKey) } });
    },
  },
});
