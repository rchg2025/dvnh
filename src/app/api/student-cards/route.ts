import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { uploadFile } from "@/lib/storage";
import { isAuthenticated } from "@/lib/auth";
import { sendStudentCardStatusEmail } from "@/lib/mail";

// Helper chuyển base64 Data URL thành Buffer
function base64ToBuffer(dataUrl: string): { buffer: Buffer; mimeType: string } {
  const matches = dataUrl.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
  if (matches && matches.length === 3) {
    return {
      mimeType: matches[1],
      buffer: Buffer.from(matches[2], "base64"),
    };
  }
  return {
    mimeType: "image/jpeg",
    buffer: Buffer.from(dataUrl, "base64"),
  };
}

// Helper chuẩn hóa đường link ảnh xem trực tiếp qua Proxy hoặc Local
function formatPhotoUrl(rawUrl?: string, driveId?: string | null): string {
  if (driveId) {
    return `/api/files/drive?id=${driveId}`;
  }
  if (!rawUrl) return "";
  if (rawUrl.startsWith("/") || rawUrl.startsWith("data:")) {
    return rawUrl;
  }
  const match = rawUrl.match(/id=([a-zA-Z0-9_-]+)/);
  if (match) {
    return `/api/files/drive?id=${match[1]}`;
  }
  return rawUrl;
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

    const [rawPhotos, total, countSubmitted, countPrinted, countRejected] = await Promise.all([
      prisma.studentCardPhoto.findMany({
        where,
        orderBy: { createdAt: "desc" },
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
      }),
      prisma.studentCardPhoto.count(),
      prisma.studentCardPhoto.count({ where: { status: "SUBMITTED" } }),
      prisma.studentCardPhoto.count({ where: { status: "PRINTED" } }),
      prisma.studentCardPhoto.count({ where: { status: "REJECTED" } }),
    ]);

    // Chuẩn hóa dữ liệu trả về cho client hiển thị chính xác
    const photos = rawPhotos.map((p) => {
      const studentClass = p.student?.class;
      const isClassId = p.className?.startsWith("cmx") || !p.className;
      const resolvedClassName = isClassId ? (studentClass?.name || p.className) : p.className;
      const resolvedFacultyName = p.facultyName || studentClass?.faculty?.name || "";
      const resolvedCampusName = p.campusName || studentClass?.campus || "";
      const resolvedPhone = p.phone || p.student?.phone || "";
      const resolvedEmail = p.email || p.student?.email || "";

      return {
        ...p,
        className: resolvedClassName,
        facultyName: resolvedFacultyName,
        campusName: resolvedCampusName,
        phone: resolvedPhone,
        email: resolvedEmail,
        croppedUrl: formatPhotoUrl(p.croppedUrl, p.driveCroppedId),
        originalUrl: formatPhotoUrl(p.originalUrl, p.driveOriginalId),
      };
    });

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

    // Kiểm tra trạng thái hồ sơ thẻ sinh viên trước đó (nếu đã in thì khóa, không cho nộp/chụp lại)
    const existingPhoto = await prisma.studentCardPhoto.findFirst({
      where: { studentCode },
      orderBy: { createdAt: "desc" },
    });

    if (existingPhoto && existingPhoto.status === "PRINTED") {
      return NextResponse.json(
        {
          error:
            "Thẻ sinh viên của bạn đã được in hoàn tất nên không thể thay đổi ảnh hoặc chụp lại. Vui lòng liên hệ trực tiếp Phòng Học sinh Sinh viên nếu cần cấp đổi thẻ mới.",
        },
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
      include: {
        class: {
          include: {
            faculty: true,
          },
        },
      },
    });

    const finalClassName = className || student?.class?.name || "";
    const finalFacultyName = facultyName || student?.class?.faculty?.name || "";
    const finalCampusName = campusName || student?.class?.campus || "";
    const finalPhone = phone || student?.phone || "";
    const finalEmail = email || student?.email || "";

    // Nếu sinh viên nhập số điện thoại hoặc email, tự động cập nhật vào bảng Student nếu chưa có hoặc có thay đổi
    if (student && (phone || email)) {
      try {
        const studentUpdateData: { phone?: string; email?: string } = {};
        const cleanPhone = phone?.trim();
        const cleanEmail = email?.trim();

        if (cleanPhone && cleanPhone !== student.phone) {
          studentUpdateData.phone = cleanPhone;
        }
        if (cleanEmail && cleanEmail !== student.email) {
          studentUpdateData.email = cleanEmail;
        }

        if (Object.keys(studentUpdateData).length > 0) {
          await prisma.student.update({
            where: { id: student.id },
            data: studentUpdateData,
          });
        }
      } catch (err) {
        console.warn("Không thể cập nhật thông tin liên hệ sinh viên:", err);
      }
    }

    // 4. Lưu bản ghi ảnh thẻ vào cơ sở dữ liệu (Cập nhật bản ghi cũ nếu đã có, hoặc tạo mới)
    let record;
    if (existingPhoto) {
      record = await prisma.studentCardPhoto.update({
        where: { id: existingPhoto.id },
        data: {
          className: finalClassName,
          facultyName: finalFacultyName,
          campusName: finalCampusName,
          phone: finalPhone,
          email: finalEmail,
          originalUrl: uploadOrigResult.url,
          croppedUrl: uploadCropResult.url,
          driveOriginalId: uploadOrigResult.driveFileId,
          driveCroppedId: uploadCropResult.driveFileId,
          storageType: uploadCropResult.storageType,
          status: "SUBMITTED",
          adminNote: note ? `Ghi chú sinh viên: ${note}` : null,
          updatedAt: new Date(),
        },
      });
    } else {
      record = await prisma.studentCardPhoto.create({
        data: {
          studentCode,
          studentName,
          className: finalClassName,
          facultyName: finalFacultyName,
          campusName: finalCampusName,
          phone: finalPhone,
          email: finalEmail,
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
    }

    // 5. Gửi email xác nhận nộp hồ sơ thành công tới sinh viên
    if (finalEmail) {
      sendStudentCardStatusEmail({
        studentName,
        studentCode,
        email: finalEmail,
        status: "SUBMITTED",
        className: finalClassName,
        facultyName: finalFacultyName,
        campusName: finalCampusName,
      }).catch((emailErr) => {
        console.error("Lỗi gửi email xác nhận ảnh thẻ:", emailErr);
      });
    }

    return NextResponse.json({
      success: true,
      message: "Nộp ảnh thẻ sinh viên thành công!",
      data: {
        ...record,
        croppedUrl: formatPhotoUrl(record.croppedUrl, record.driveCroppedId),
        originalUrl: formatPhotoUrl(record.originalUrl, record.driveOriginalId),
      },
    });
  } catch (error: any) {
    console.error("Lỗi nộp ảnh thẻ sinh viên:", error);
    return NextResponse.json(
      { error: error.message || "Lỗi xử lý lưu ảnh thẻ sinh viên" },
      { status: 500 }
    );
  }
}
