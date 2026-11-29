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
    const { code, name, campus, academicYear, facultyId } = body;

    const updated = await prisma.class.update({
      where: { id },
      data: {
        code: code?.trim(),
        name: name?.trim(),
        campus: campus?.trim() || null,
        academicYear: academicYear?.trim() || null,
        facultyId,
      },
      include: { faculty: true },
    });

    return NextResponse.json({ success: true, message: "Cập nhật lớp thành công", class: updated });
  } catch (error: any) {
    console.error("Lỗi cập nhật lớp:", error);
    return NextResponse.json({ error: error.message || "Lỗi cập nhật lớp" }, { status: 500 });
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
    await prisma.class.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Đã xóa lớp học thành công" });
  } catch (error: any) {
    console.error("Lỗi xóa lớp:", error);
    return NextResponse.json({ error: "Lỗi xóa lớp" }, { status: 500 });
  }
}
