import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const cost = 32768;
function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: cost, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  if (password.length < 12 || password.length > 128) throw new Error("Password must contain 12–128 characters.");
  const salt = randomBytes(16);
  const hash = await derive(password, salt);
  return `scrypt-v1$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored?: string | null): Promise<boolean> {
  const parts = stored?.split("$");
  const valid = parts?.length === 3 && parts[0] === "scrypt-v1"
    && /^[A-Za-z0-9_-]{22}$/.test(parts[1]) && /^[A-Za-z0-9_-]{86}$/.test(parts[2]);
  const salt = valid ? Buffer.from(parts![1], "base64url") : Buffer.alloc(16);
  const expected = valid ? Buffer.from(parts![2], "base64url") : Buffer.alloc(64);
  const actual = await derive(password.slice(0, 128), salt);
  return Boolean(valid && password.length <= 128 && timingSafeEqual(actual, expected));
}
