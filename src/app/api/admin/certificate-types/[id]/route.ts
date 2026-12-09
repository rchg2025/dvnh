import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentAdmin, isAuthenticated } from "@/lib/auth";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentAdmin = await getCurrentAdmin();
    if (!currentAdmin) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const { code, name, description, processingDays, fee, requiredDocsList, templateNote, isActive, order } = body;
    if (currentAdmin.role !== "ADMIN" && body.managerIds !== undefined) {
      return NextResponse.json({ error: "Chỉ ADMIN mới được phân công thành viên phụ trách" }, { status: 403 });
    }
    const submittedManagerIds = currentAdmin.role === "ADMIN" ? body.managerIds ?? [] : [];
    if (
      !Array.isArray(submittedManagerIds) ||
      submittedManagerIds.some((memberId: unknown) => typeof memberId !== "string")
    ) {
      return NextResponse.json({ error: "Danh sách thành viên phụ trách không hợp lệ" }, { status: 400 });
    }
    const managerIds = [...new Set(submittedManagerIds as string[])];

    const eligibleManagers = await prisma.adminUser.findMany({
      where: { id: { in: managerIds }, role: "MANAGER", active: true },
      select: { id: true },
    });
    if (eligibleManagers.length !== managerIds.length) {
      return NextResponse.json({ error: "Chỉ có thể phân công thành viên MANAGER đang hoạt động" }, { status: 400 });
    }

    const updated = await prisma.certificateType.update({
      where: { id },
      data: {
        code: code?.trim().toUpperCase(),
        name: name?.trim(),
        description: description?.trim() || null,
        processingDays: parseInt(processingDays, 10) || 1,
        fee: parseFloat(fee) || 0,
        requiredDocs: Array.isArray(requiredDocsList) ? JSON.stringify(requiredDocsList) : null,
        templateNote: templateNote?.trim() || null,
        isActive: isActive !== false,
        order: parseInt(order, 10) || 0,
        ...(currentAdmin.role === "ADMIN"
          ? { managers: { set: managerIds.map((memberId: string) => ({ id: memberId })) } }
          : {}),
      },
    });

    return NextResponse.json({ success: true, message: "Cập nhật loại giấy thành công", certificateType: updated });
  } catch (error: any) {
    console.error("Lỗi cập nhật loại giấy tờ:", error);
    return NextResponse.json({ error: error.message || "Lỗi cập nhật loại giấy tờ" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authed = await isAuthenticated();
    if (!authed) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

    const { id } = await params;
    await prisma.certificateType.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Đã xóa loại giấy thành công" });
  } catch (error: any) {
    console.error("Lỗi xóa loại giấy tờ:", error);
    return NextResponse.json({ error: "Lỗi xóa loại giấy tờ" }, { status: 500 });
  }
}
