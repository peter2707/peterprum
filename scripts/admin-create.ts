import "dotenv/config";
import { createInterface, emitKeypressEvents } from "node:readline";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { z } from "zod";
import { hashPassword } from "../src/lib/auth/password";

function askEmail(): Promise<string> {
  return new Promise((resolve) => {
    const reader = createInterface({ input: process.stdin, output: process.stdout });
    reader.question("Administrator email: ", (answer) => { reader.close(); resolve(answer); });
  });
}
function askPassword(): Promise<string> {
  if (!process.stdin.isTTY) throw new Error("A terminal or ADMIN_PASSWORD is required.");
  process.stdout.write("Password (12–128 characters): ");
  emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  return new Promise((resolve, reject) => {
    const chars: string[] = [];
    const finish = () => {
      process.stdin.off("keypress", onKey);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");
    };
    function onKey(text: string, key: { name?: string; ctrl?: boolean; meta?: boolean }) {
      if (key.ctrl && key.name === "c") { finish(); reject(new Error("Cancelled.")); }
      else if (key.name === "return" || key.name === "enter") { finish(); resolve(chars.join("")); }
      else if (key.name === "backspace") chars.pop();
      else if (!key.ctrl && !key.meta && text && chars.length < 128) chars.push(...text.slice(0, 128 - chars.length));
    }
    process.stdin.on("keypress", onKey);
  });
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required.");
  const emailInput = process.env.ADMIN_EMAIL || (process.stdin.isTTY ? await askEmail() : "");
  const email = z.string().trim().toLowerCase().email().max(254).parse(emailInput);
  const password = process.env.ADMIN_PASSWORD || await askPassword();
  const passwordHash = await hashPassword(password);
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const existing = await db.administrator.findUnique({ where: { email } });
    const reset = process.argv.includes("--reset");
    if (existing && !reset) throw new Error("Administrator already exists. Use --reset to rotate the password and revoke sessions.");
    if (!existing && reset) throw new Error("Administrator does not exist.");
    await db.$transaction(async (tx) => {
      const admin = existing
        ? await tx.administrator.update({ where: { id: existing.id }, data: { passwordHash } })
        : await tx.administrator.create({ data: { email, passwordHash, role: "OWNER" } });
      if (existing) await tx.authSession.deleteMany({ where: { administratorId: admin.id } });
      await tx.auditLog.create({ data: { administratorId: admin.id,
        action: existing ? "PASSWORD_ROTATED" : "ADMIN_CREATED", resource: "administrator", resourceId: admin.id } });
    });
    console.log(existing ? "Password rotated and sessions revoked." : "Administrator created.");
  } finally { await db.$disconnect(); }
}
main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Administrator setup failed.");
  process.exitCode = 1;
});
