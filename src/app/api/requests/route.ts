import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// Hàm sinh mã hồ sơ tự động dạng: HS-YYYYMM-XXXX
async function generateRequestCode(): Promise<string> {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prefix = `HS-${yearMonth}-`;

  const latest = await prisma.certificateRequest.findFirst({
    where: {
      requestCode: {
        startsWith: prefix,
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    select: { requestCode: true },
  });

  let nextNum = 1;
  if (latest && latest.requestCode) {
    const parts = latest.requestCode.split("-");
    if (parts.length === 3) {
      const parsed = parseInt(parts[2], 10);
      if (!isNaN(parsed)) {
        nextNum = parsed + 1;
      }
    }
  }

  return `${prefix}${String(nextNum).padStart(4, "0")}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      studentCode,
      certificateTypeId,
      quantity,
      purpose,
      contactPhone,
      contactEmail,
      note,
      attachedFiles,
    } = body;

    if (!studentCode || !certificateTypeId || !purpose || !contactPhone) {
      return NextResponse.json(
        { error: "Vui lòng điền đầy đủ các thông tin bắt buộc (*)" },
        { status: 400 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { studentCode },
      include: {
        class: {
          include: { faculty: true },
        },
      },
    });

    if (!student) {
      return NextResponse.json(
        { error: "Không tìm thấy thông tin Sinh viên với mã đã cung cấp" },
        { status: 404 }
      );
    }

    const certType = await prisma.certificateType.findUnique({
      where: { id: certificateTypeId },
    });

    if (!certType) {
      return NextResponse.json(
        { error: "Loại giấy xác nhận/chứng nhận không tồn tại hoặc đã ngừng cung cấp" },
        { status: 404 }
      );
    }

    const requestCode = await generateRequestCode();

    const newRequest = await prisma.certificateRequest.create({
      data: {
        requestCode,
        studentId: student.id,
        certificateTypeId: certType.id,
        quantity: Math.max(1, parseInt(quantity, 10) || 1),
        purpose: purpose.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail ? contactEmail.trim() : null,
        note: note ? note.trim() : null,
        status: "PENDING",
        attachedFiles: attachedFiles ? JSON.stringify(attachedFiles) : null,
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

    return NextResponse.json({
      success: true,
      message: "Đăng ký cấp giấy thành công! Vui lòng lưu lại Mã hồ sơ để tra cứu tiến độ.",
      requestCode: newRequest.requestCode,
      request: newRequest,
    });
  } catch (error: any) {
    console.error("Lỗi tạo đơn đăng ký:", error);
    return NextResponse.json(
      { error: error.message || "Đã xảy ra lỗi khi gửi yêu cầu đăng ký" },
      { status: 500 }
    );
  }
}
