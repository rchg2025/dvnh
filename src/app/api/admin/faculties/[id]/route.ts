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
    const { code, name, description, email, phone, office } = body;

    const updated = await prisma.faculty.update({
      where: { id },
      data: {
        code: code?.trim(),
        name: name?.trim(),
        description: description?.trim() || null,
        email: email?.trim() || null,
        phone: phone?.trim() || null,
        office: office?.trim() || null,
      },
    });

    return NextResponse.json({ success: true, message: "Cập nhật khoa thành công", faculty: updated });
  } catch (error: any) {
    console.error("Lỗi cập nhật khoa:", error);
    return NextResponse.json({ error: error.message || "Lỗi cập nhật khoa" }, { status: 500 });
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
    await prisma.faculty.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Đã xóa khoa thành công" });
  } catch (error: any) {
    console.error("Lỗi xóa khoa:", error);
    return NextResponse.json({ error: "Lỗi xóa khoa" }, { status: 500 });
  }
}
