import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("query")?.trim();

    if (!query) {
      return NextResponse.json({ error: "Vui lòng nhập Mã hồ sơ hoặc Mã HSSV để tra cứu" }, { status: 400 });
    }

    // 1. Kiểm tra nếu tìm theo mã hồ sơ (thường bắt đầu bằng HS-)
    const singleRequest = await prisma.certificateRequest.findUnique({
      where: { requestCode: query },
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

    if (singleRequest) {
      let files = [];
      try {
        if (singleRequest.attachedFiles) files = JSON.parse(singleRequest.attachedFiles);
      } catch {}

      return NextResponse.json({
        success: true,
        foundType: "SINGLE",
        data: {
          ...singleRequest,
          attachedFilesParsed: files,
        },
      });
    }

    // 2. Nếu không tìm thấy bằng mã hồ sơ, tra cứu danh sách các hồ sơ của Mã HSSV
    const student = await prisma.student.findUnique({
      where: { studentCode: query },
      include: {
        class: {
          include: { faculty: true },
        },
        certificateRequests: {
          include: {
            certificateType: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (student) {
      const requests = student.certificateRequests.map((r) => {
        let files = [];
        try {
          if (r.attachedFiles) files = JSON.parse(r.attachedFiles);
        } catch {}
        return {
          ...r,
          student: {
            fullName: student.fullName,
            studentCode: student.studentCode,
            className: student.class.name,
            facultyName: student.class.faculty.name,
          },
          attachedFilesParsed: files,
        };
      });

      return NextResponse.json({
        success: true,
        foundType: "LIST",
        student: {
          fullName: student.fullName,
          studentCode: student.studentCode,
          className: student.class.name,
          facultyName: student.class.faculty.name,
        },
        requests,
      });
    }

    return NextResponse.json(
      { error: `Không tìm thấy hồ sơ hoặc sinh viên nào khớp với từ khóa: "${query}"` },
      { status: 404 }
    );
  } catch (error: any) {
    console.error("Lỗi tra cứu hồ sơ:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tra cứu hồ sơ" }, { status: 500 });
  }
}
