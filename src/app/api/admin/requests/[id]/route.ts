import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentAdmin = await getCurrentAdmin();
    if (!currentAdmin) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { id } = await params;

    const request = await prisma.certificateRequest.findFirst({
      where: {
        id,
        ...(currentAdmin.role === "ADMIN"
          ? {}
          : { certificateType: { managers: { some: { id: currentAdmin.id } } } }),
      },
      include: {
        certificateType: true,
        student: {
          include: {
            class: {
              include: { faculty: true },
            },
          },
        },
      },
    });

    if (!request) {
      return NextResponse.json({ error: "Không tìm thấy hồ sơ yêu cầu" }, { status: 404 });
    }

    let files = [];
    try {
      if (request.attachedFiles) files = JSON.parse(request.attachedFiles);
    } catch {}

    return NextResponse.json({
      success: true,
      request: {
        ...request,
        attachedFilesParsed: files,
      },
    });
  } catch (error: any) {
    console.error("Lỗi lấy chi tiết hồ sơ:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải chi tiết hồ sơ" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentAdmin = await getCurrentAdmin();
    if (!currentAdmin) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { id } = await params;
    const accessibleRequest = await prisma.certificateRequest.findFirst({
      where: {
        id,
        ...(currentAdmin.role === "ADMIN"
          ? {}
          : { certificateType: { managers: { some: { id: currentAdmin.id } } } }),
      },
      select: { id: true },
    });
    if (!accessibleRequest) {
      return NextResponse.json({ error: "Không tìm thấy hồ sơ yêu cầu" }, { status: 404 });
    }

    const body = await req.json();

    const {
      status,
      adminFeedback,
      reviewerName,
      issuedCertificateUrl,
      issuedCertificateName,
      issuedCertificateDriveId,
    } = body;

    const updateData: any = {};

    if (status !== undefined) updateData.status = status;
    if (adminFeedback !== undefined) updateData.adminFeedback = adminFeedback;
    if (reviewerName !== undefined) updateData.reviewerName = reviewerName;

    // Nếu có file giấy xác nhận / chứng nhận tải lên cho sinh viên
    if (issuedCertificateUrl !== undefined) {
      updateData.issuedCertificateUrl = issuedCertificateUrl;
      updateData.issuedCertificateName = issuedCertificateName || "Giay_chung_nhan_dien_tu.pdf";
      if (issuedCertificateDriveId !== undefined) {
        updateData.issuedCertificateDriveId = issuedCertificateDriveId;
      }
      updateData.issuedAt = new Date();
    }

    if (status === "APPROVED" || status === "REJECTED") {
      updateData.reviewedAt = new Date();
    }

    const updated = await prisma.certificateRequest.update({
      where: { id },
      data: updateData,
      include: {
        certificateType: true,
        student: {
          include: {
            class: {
              include: { faculty: true },
            },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: "Cập nhật hồ sơ thành công",
      request: updated,
    });
  } catch (error: any) {
    console.error("Lỗi cập nhật hồ sơ:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi cập nhật hồ sơ" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentAdmin = await getCurrentAdmin();
    if (!currentAdmin) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { id } = await params;
    if (currentAdmin.role !== "ADMIN") {
      const accessibleRequest = await prisma.certificateRequest.findFirst({
        where: {
          id,
          certificateType: { managers: { some: { id: currentAdmin.id } } },
        },
        select: { id: true },
      });
      if (!accessibleRequest) {
        return NextResponse.json({ error: "Không tìm thấy hồ sơ yêu cầu" }, { status: 404 });
      }
    }
    await prisma.certificateRequest.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Đã xóa hồ sơ thành công" });
  } catch (error: any) {
    console.error("Lỗi xóa hồ sơ:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi xóa hồ sơ" }, { status: 500 });
  }
}
