import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth";

/**
 * GET: Lấy danh sách thành viên quản trị (Chỉ dành cho ADMIN)
 */
export async function GET() {
  try {
    const currentAdmin = await getCurrentAdmin();
    if (!currentAdmin) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    if (currentAdmin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Chỉ Quản trị viên (ADMIN) mới có quyền truy cập danh sách thành viên" },
        { status: 403 }
      );
    }

    const users = await prisma.adminUser.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ success: true, users });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách thành viên:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải danh sách thành viên" }, { status: 500 });
  }
}

/**
 * POST: Tạo tài khoản thành viên mới (Chỉ dành cho ADMIN)
 */
export async function POST(req: NextRequest) {
  try {
    const currentAdmin = await getCurrentAdmin();
    if (!currentAdmin) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    if (currentAdmin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Chỉ Quản trị viên (ADMIN) mới có quyền tạo tài khoản thành viên" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { username, password, fullName, email, role, active } = body;

    const cleanUsername = username?.trim().toLowerCase();
    const cleanFullName = fullName?.trim();
    const cleanEmail = email?.trim()?.toLowerCase() || null;
    const cleanPassword = password?.trim();
    const cleanRole = role === "ADMIN" ? "ADMIN" : "MANAGER";

    if (!cleanUsername || cleanUsername.length < 3) {
      return NextResponse.json(
        { error: "Tên đăng nhập phải có ít nhất 3 ký tự" },
        { status: 400 }
      );
    }

    if (!/^[a-z0-9_.-]+$/.test(cleanUsername)) {
      return NextResponse.json(
        { error: "Tên đăng nhập chỉ được chứa chữ cái không dấu, số, dấu gạch dưới hoặc gạch ngang" },
        { status: 400 }
      );
    }

    if (!cleanFullName) {
      return NextResponse.json(
        { error: "Vui lòng nhập Họ và tên thành viên" },
        { status: 400 }
      );
    }

    if (!cleanPassword || cleanPassword.length < 6) {
      return NextResponse.json(
        { error: "Mật khẩu phải có ít nhất 6 ký tự" },
        { status: 400 }
      );
    }

    // Kiểm tra tên đăng nhập đã tồn tại chưa
    const existing = await prisma.adminUser.findUnique({
      where: { username: cleanUsername },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Tên đăng nhập "${cleanUsername}" đã được sử dụng. Vui lòng chọn tên khác.` },
        { status: 400 }
      );
    }

    const newUser = await prisma.adminUser.create({
      data: {
        username: cleanUsername,
        passwordHash: cleanPassword,
        fullName: cleanFullName,
        email: cleanEmail,
        role: cleanRole,
        active: active !== undefined ? Boolean(active) : true,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Đã tạo tài khoản "${newUser.username}" thành công với vai trò ${newUser.role}`,
      user: newUser,
    });
  } catch (error: any) {
    console.error("Lỗi tạo thành viên:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tạo tài khoản thành viên" }, { status: 500 });
  }
}
