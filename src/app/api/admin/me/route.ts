import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";

export async function POST() {
  const res = NextResponse.json({ success: true, message: "Đã đăng xuất" });
  res.cookies.delete("dvnh_admin_session");
  return res;
}

export async function GET() {
  const authed = await isAuthenticated();
  return NextResponse.json({ authenticated: authed });
}
