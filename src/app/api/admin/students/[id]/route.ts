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

    const {
      studentCode,
      lastName,
      firstName,
      fullName,
      gender,
      dateOfBirth,
      citizenId,
      email,
      phone,
      address,
      status,
      note,
      classId,
    } = body;

    const computedFullName = fullName || `${lastName || ""} ${firstName || ""}`.trim();

    const updated = await prisma.student.update({
      where: { id },
      data: {
        studentCode: studentCode?.trim(),
        lastName: lastName?.trim(),
        firstName: firstName?.trim(),
        fullName: computedFullName,
        gender,
        dateOfBirth: dateOfBirth?.trim(),
        citizenId: citizenId?.trim() || null,
        email: email?.trim() || null,
        phone: phone?.trim() || null,
        address: address?.trim() || null,
        status,
        note: note?.trim() || null,
        classId,
      },
    });

    return NextResponse.json({ success: true, message: "Cập nhật sinh viên thành công", student: updated });
  } catch (error: any) {
    console.error("Lỗi cập nhật sinh viên:", error);
    return NextResponse.json({ error: error.message || "Lỗi cập nhật sinh viên" }, { status: 500 });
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
    await prisma.student.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Đã xóa sinh viên" });
  } catch (error: any) {
    console.error("Lỗi xóa sinh viên:", error);
    return NextResponse.json({ error: "Lỗi xóa sinh viên" }, { status: 500 });
  }
}
