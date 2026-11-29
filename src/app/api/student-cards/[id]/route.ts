import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authed = await isAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Chưa đăng nhập quyền Quản trị" }, { status: 401 });
    }

    const { id } = await params;
    const { status, adminNote } = await req.json();

    const data: any = {};
    if (status) {
      data.status = status;
      if (status === "PRINTED") {
        data.printedAt = new Date();
      }
    }
    if (adminNote !== undefined) {
      data.adminNote = adminNote;
    }

    const updated = await prisma.studentCardPhoto.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    console.error("Lỗi cập nhật trạng thái ảnh thẻ:", error);
    return NextResponse.json(
      { error: error.message || "Lỗi cập nhật ảnh thẻ" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authed = await isAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Chưa đăng nhập quyền Quản trị" }, { status: 401 });
    }

    const { id } = await params;
    await prisma.studentCardPhoto.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "Đã xóa ảnh thẻ" });
  } catch (error: any) {
    console.error("Lỗi xóa ảnh thẻ:", error);
    return NextResponse.json({ error: "Lỗi xóa ảnh thẻ" }, { status: 500 });
  }
}
