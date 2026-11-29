import { cookies } from "next/headers";
import crypto from "crypto";

const SECRET = process.env.ADMIN_SESSION_SECRET || "dvnh-super-secret-token-key";

export function signToken(username: string): string {
  const payload = `${username}:${Date.now()}`;
  const signature = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  return Buffer.from(`${payload}:${signature}`).toString("base64");
}

export function verifyToken(token: string): { valid: boolean; username?: string } {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf8");
    const [username, timestamp, signature] = decoded.split(":");
    if (!username || !timestamp || !signature) return { valid: false };

    const expectedSig = crypto.createHmac("sha256", SECRET).update(`${username}:${timestamp}`).digest("hex");
    if (expectedSig !== signature) return { valid: false };

    // Hết hạn sau 7 ngày
    const diff = Date.now() - parseInt(timestamp, 10);
    if (diff > 7 * 24 * 60 * 60 * 1000) return { valid: false };

    return { valid: true, username };
  } catch {
    return { valid: false };
  }
}

export async function isAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get("dvnh_admin_session")?.value;
  if (!token) return false;
  const { valid } = verifyToken(token);
  return valid;
}
