import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";

export async function POST() {
  const res = NextResponse.json({ success: true, message: "Đã đăng xuất" });
  res.cookies.delete("dvnh_admin_session");
  return res;
}

export async function GET() {
  const user = await getCurrentAdmin();
  if (!user) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, user });
}
