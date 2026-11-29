import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth";

/**
 * PATCH: Cập nhật thông tin thành viên (Chỉ dành cho ADMIN)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentAdmin = await getCurrentAdmin();
    if (!currentAdmin) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    if (currentAdmin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Chỉ Quản trị viên (ADMIN) mới có quyền chỉnh sửa tài khoản thành viên" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const { fullName, email, role, active, password } = body;

    const user = await prisma.adminUser.findUnique({
      where: { id },
    });

    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thành viên này trong hệ thống" }, { status: 404 });
    }

    // Chặn người dùng tự hạ quyền hoặc tự khóa tài khoản của chính mình
    if (user.username === currentAdmin.username) {
      if (active === false) {
        return NextResponse.json(
          { error: "Bạn không thể tự khóa tài khoản đang đăng nhập của chính mình" },
          { status: 400 }
        );
      }
      if (role && role !== "ADMIN") {
        return NextResponse.json(
          { error: "Bạn không thể tự hạ quyền quản trị ADMIN của chính mình" },
          { status: 400 }
        );
      }
    }

    const updateData: any = {};
    if (fullName && fullName.trim()) {
      updateData.fullName = fullName.trim();
    }
    if (email !== undefined) {
      updateData.email = email?.trim()?.toLowerCase() || null;
    }
    if (role && (role === "ADMIN" || role === "MANAGER")) {
      updateData.role = role;
    }
    if (active !== undefined) {
      updateData.active = Boolean(active);
    }
    if (password && password.trim()) {
      if (password.trim().length < 6) {
        return NextResponse.json({ error: "Mật khẩu mới phải có ít nhất 6 ký tự" }, { status: 400 });
      }
      updateData.passwordHash = password.trim();
    }

    const updated = await prisma.adminUser.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        role: true,
        active: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật thông tin tài khoản "${updated.username}" thành công`,
      user: updated,
    });
  } catch (error: any) {
    console.error("Lỗi cập nhật thành viên:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi cập nhật thành viên" }, { status: 500 });
  }
}

/**
 * DELETE: Xóa tài khoản thành viên (Chỉ dành cho ADMIN)
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentAdmin = await getCurrentAdmin();
    if (!currentAdmin) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    if (currentAdmin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Chỉ Quản trị viên (ADMIN) mới có quyền xóa tài khoản thành viên" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const user = await prisma.adminUser.findUnique({
      where: { id },
    });

    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy thành viên cần xóa" }, { status: 404 });
    }

    // Chặn xóa tài khoản root admin
    if (user.username === "admin") {
      return NextResponse.json(
        { error: "Không được phép xóa tài khoản quản trị hệ thống gốc (admin)" },
        { status: 400 }
      );
    }

    // Chặn xóa chính mình
    if (user.username === currentAdmin.username) {
      return NextResponse.json(
        { error: "Bạn không thể tự xóa tài khoản của chính mình" },
        { status: 400 }
      );
    }

    await prisma.adminUser.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: `Đã xóa tài khoản "${user.username}" khỏi hệ thống`,
    });
  } catch (error: any) {
    console.error("Lỗi xóa thành viên:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi xóa thành viên" }, { status: 500 });
  }
}
