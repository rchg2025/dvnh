import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { signToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: "Vui lòng nhập tên đăng nhập và mật khẩu" }, { status: 400 });
    }

    const admin = await prisma.adminUser.findUnique({
      where: { username },
    });

    const envPass = process.env.ADMIN_PASSWORD || "admin123@dvnh";

    // Cho phép đăng nhập nếu khớp DB hoặc mật khẩu cấu hình trong .env
    const isMatch =
      (admin && admin.passwordHash === password) ||
      (username === "admin" && password === envPass);

    if (!isMatch) {
      return NextResponse.json({ error: "Tên đăng nhập hoặc mật khẩu không chính xác" }, { status: 401 });
    }

    if (admin && !admin.active) {
      return NextResponse.json(
        { error: "Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ Quản trị viên để được hỗ trợ." },
        { status: 403 }
      );
    }

    const token = signToken(username);

    const res = NextResponse.json({
      success: true,
      message: "Đăng nhập quản trị thành công",
      user: {
        username: admin?.username || "admin",
        fullName: admin?.fullName || "Quản trị viên",
        role: admin?.role || "ADMIN",
      },
    });

    res.cookies.set("dvnh_admin_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60, // 7 ngày
      path: "/",
    });

    return res;
  } catch (error: any) {
    console.error("Lỗi đăng nhập admin:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi đăng nhập" }, { status: 500 });
  }
}
