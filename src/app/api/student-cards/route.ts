import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { uploadFile } from "@/lib/storage";
import { isAuthenticated } from "@/lib/auth";

// Helper chuyển base64 Data URL thành Buffer
function base64ToBuffer(dataUrl: string): { buffer: Buffer; mimeType: string } {
  const matches = dataUrl.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
  if (matches && matches.length === 3) {
    return {
      mimeType: matches[1],
      buffer: Buffer.from(matches[2], "base64"),
    };
  }
  // Nếu là base64 thuần
  return {
    mimeType: "image/jpeg",
    buffer: Buffer.from(dataUrl, "base64"),
  };
}

/**
 * GET: Quản trị viên lấy danh sách hồ sơ ảnh thẻ sinh viên
 */
export async function GET(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Chưa đăng nhập quyền Quản trị" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status") || "ALL";

    const where: any = {};
    if (status !== "ALL") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { studentCode: { contains: search } },
        { studentName: { contains: search } },
        { className: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [photos, total, countSubmitted, countPrinted, countRejected] = await Promise.all([
      prisma.studentCardPhoto.findMany({
        where,
        orderBy: { createdAt: "desc" },
      }),
      prisma.studentCardPhoto.count(),
      prisma.studentCardPhoto.count({ where: { status: "SUBMITTED" } }),
      prisma.studentCardPhoto.count({ where: { status: "PRINTED" } }),
      prisma.studentCardPhoto.count({ where: { status: "REJECTED" } }),
    ]);

    return NextResponse.json({
      success: true,
      photos,
      stats: {
        total,
        submitted: countSubmitted,
        printed: countPrinted,
        rejected: countRejected,
      },
    });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách ảnh thẻ sinh viên:", error);
    return NextResponse.json(
      { error: "Lỗi hệ thống khi tải danh sách ảnh thẻ" },
      { status: 500 }
    );
  }
}

/**
 * POST: Sinh viên nộp ảnh thẻ (ảnh gốc + ảnh 3x4 đã cắt)
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      studentCode,
      studentName,
      className,
      facultyName,
      campusName,
      phone,
      email,
      originalImage,
      croppedImage,
      note,
    } = body;

    if (!studentCode || !studentName) {
      return NextResponse.json(
        { error: "Mã số sinh viên và Họ tên là bắt buộc" },
        { status: 400 }
      );
    }

    if (!originalImage || !croppedImage) {
      return NextResponse.json(
        { error: "Vui lòng chụp hoặc tải lên đầy đủ ảnh gốc và ảnh 3x4" },
        { status: 400 }
      );
    }

    // 1. Lưu ảnh gốc
    const origData = base64ToBuffer(originalImage);
    const origFileName = `${studentCode}_FULL_${Date.now()}.jpg`;
    const uploadOrigResult = await uploadFile(
      origData.buffer,
      origFileName,
      origData.mimeType || "image/jpeg",
      "student_cards"
    );

    // 2. Lưu ảnh 3x4 đã cắt
    const cropData = base64ToBuffer(croppedImage);
    const cropFileName = `${studentCode}_3x4_${Date.now()}.jpg`;
    const uploadCropResult = await uploadFile(
      cropData.buffer,
      cropFileName,
      cropData.mimeType || "image/jpeg",
      "student_cards"
    );

    // 3. Tìm sinh viên trong database để liên kết
    const student = await prisma.student.findUnique({
      where: { studentCode },
    });

    // 4. Lưu bản ghi ảnh thẻ vào cơ sở dữ liệu
    const record = await prisma.studentCardPhoto.create({
      data: {
        studentCode,
        studentName,
        className: className || student?.classId || "",
        facultyName: facultyName || "",
        campusName: campusName || "",
        phone: phone || student?.phone || "",
        email: email || student?.email || "",
        originalUrl: uploadOrigResult.url,
        croppedUrl: uploadCropResult.url,
        driveOriginalId: uploadOrigResult.driveFileId,
        driveCroppedId: uploadCropResult.driveFileId,
        storageType: uploadCropResult.storageType,
        status: "SUBMITTED",
        adminNote: note ? `Ghi chú sinh viên: ${note}` : null,
        studentId: student?.id || null,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Nộp ảnh thẻ sinh viên thành công!",
      data: record,
    });
  } catch (error: any) {
    console.error("Lỗi nộp ảnh thẻ sinh viên:", error);
    return NextResponse.json(
      { error: error.message || "Lỗi xử lý lưu ảnh thẻ sinh viên" },
      { status: 500 }
    );
  }
}
