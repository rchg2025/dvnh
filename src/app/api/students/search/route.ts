import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code")?.trim();

    if (!code) {
      return NextResponse.json({ error: "Vui lòng nhập Mã HSSV" }, { status: 400 });
    }

    // Tìm kiếm chính xác trước
    let student = await prisma.student.findUnique({
      where: { studentCode: code },
      include: {
        class: {
          include: {
            faculty: true,
          },
        },
      },
    });

    // Nếu không thấy, tìm kiếm không phân biệt hoa thường hoặc tương đối
    if (!student) {
      const candidates = await prisma.student.findMany({
        where: {
          OR: [
            { studentCode: { contains: code } },
            { fullName: { contains: code } },
          ],
        },
        include: {
          class: {
            include: {
              faculty: true,
            },
          },
        },
        take: 5,
      });

      if (candidates.length === 1) {
        student = candidates[0];
      } else if (candidates.length > 1) {
        return NextResponse.json({
          multiple: true,
          students: candidates.map((s) => ({
            id: s.id,
            studentCode: s.studentCode,
            fullName: s.fullName,
            dateOfBirth: s.dateOfBirth,
            gender: s.gender,
            className: s.class.name,
            facultyName: s.class.faculty.name,
            status: s.status,
          })),
        });
      }
    }

    if (!student) {
      return NextResponse.json(
        { error: `Không tìm thấy thông tin Sinh viên với mã: "${code}". Vui lòng kiểm tra lại!` },
        { status: 404 }
      );
    }

    // Tra cứu hồ sơ ảnh thẻ mới nhất của sinh viên (nếu có)
    const latestCardPhoto = await prisma.studentCardPhoto.findFirst({
      where: { studentCode: student.studentCode },
      orderBy: { createdAt: "desc" },
    });

    let cardPhotoFormatted = null;
    if (latestCardPhoto) {
      cardPhotoFormatted = {
        id: latestCardPhoto.id,
        status: latestCardPhoto.status,
        adminNote: latestCardPhoto.adminNote,
        printedAt: latestCardPhoto.printedAt,
        createdAt: latestCardPhoto.createdAt,
        croppedUrl: latestCardPhoto.driveCroppedId
          ? `/api/files/drive?id=${latestCardPhoto.driveCroppedId}`
          : latestCardPhoto.croppedUrl,
        originalUrl: latestCardPhoto.driveOriginalId
          ? `/api/files/drive?id=${latestCardPhoto.driveOriginalId}`
          : latestCardPhoto.originalUrl,
      };
    }

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentCode: student.studentCode,
        fullName: student.fullName,
        lastName: student.lastName,
        firstName: student.firstName,
        gender: student.gender,
        dateOfBirth: student.dateOfBirth,
        phone: student.phone,
        email: student.email,
        status: student.status,
        note: student.note,
        className: student.class?.name || "",
        classCode: student.class?.code || "",
        campus: student.class?.campus || "",
        academicYear: student.class?.academicYear || "",
        facultyName: student.class?.faculty?.name || "",
        facultyCode: student.class?.faculty?.code || "",
        class: student.class
          ? {
              id: student.class.id,
              name: student.class.name,
              code: student.class.code,
              campus: student.class.campus,
              faculty: {
                id: student.class.faculty?.id,
                name: student.class.faculty?.name || "",
                code: student.class.faculty?.code || "",
              },
            }
          : undefined,
      },
      cardPhoto: cardPhotoFormatted,
    });
  } catch (error: any) {
    console.error("Lỗi tìm kiếm sinh viên:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tra cứu dữ liệu" }, { status: 500 });
  }
}
