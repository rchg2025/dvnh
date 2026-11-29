import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authed = await isAuthenticated();
    if (!authed) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const { code, name, description, processingDays, fee, requiredDocsList, templateNote, isActive, order } = body;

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
