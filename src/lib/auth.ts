import { cookies } from "next/headers";
import crypto from "crypto";
import { prisma } from "@/lib/db";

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

export interface AdminUserSession {
  id: string;
  username: string;
  fullName: string;
  role: "ADMIN" | "MANAGER";
  active: boolean;
}

export async function getCurrentAdmin(): Promise<AdminUserSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("dvnh_admin_session")?.value;
    if (!token) return null;
    const { valid, username } = verifyToken(token);
    if (!valid || !username) return null;

    const user = await prisma.adminUser.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        fullName: true,
        role: true,
        active: true,
      },
    });

    if (user) {
      if (!user.active) return null;
      return {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: (user.role === "MANAGER" ? "MANAGER" : "ADMIN") as "ADMIN" | "MANAGER",
        active: user.active,
      };
    }

    // Fallback cho tài khoản admin mặc định từ hệ thống
    if (username === "admin") {
      return {
        id: "default-admin",
        username: "admin",
        fullName: "Quản trị viên Hệ thống",
        role: "ADMIN",
        active: true,
      };
    }

    return null;
  } catch (err) {
    console.error("Lỗi xác thực getCurrentAdmin:", err);
    return null;
  }
}

export async function isAuthenticated(): Promise<boolean> {
  const admin = await getCurrentAdmin();
  return admin !== null;
}
