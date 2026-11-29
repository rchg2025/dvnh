import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";
import { sendStudentCardStatusEmail } from "@/lib/mail";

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
    const body = await req.json();
    const { status, adminNote, email: newEmail, sendNotification = true } = body;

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
    if (newEmail !== undefined && newEmail.trim()) {
      data.email = newEmail.trim();
    }

    const updated = await prisma.studentCardPhoto.update({
      where: { id },
      data,
      include: {
        student: {
          include: {
            class: {
              include: {
                faculty: true,
              },
            },
          },
        },
      },
    });

    // Xác định email gửi thông báo
    const targetEmail =
      updated.email || updated.student?.email || (newEmail ? newEmail.trim() : "");

    let emailSent = false;
    if (sendNotification && targetEmail && status && (status === "PRINTED" || status === "REJECTED")) {
      try {
        await sendStudentCardStatusEmail({
          studentName: updated.studentName,
          studentCode: updated.studentCode,
          email: targetEmail,
          status,
          adminNote: updated.adminNote || undefined,
          className: updated.className || updated.student?.class?.name,
          facultyName: updated.facultyName || updated.student?.class?.faculty?.name,
          campusName: updated.campusName || updated.student?.class?.campus || undefined,
        });
        emailSent = true;
      } catch (emailErr) {
        console.error("Lỗi gửi email cập nhật thẻ SV:", emailErr);
      }
    }

    return NextResponse.json({
      success: true,
      data: updated,
      emailSent,
      targetEmail: targetEmail || null,
    });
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
