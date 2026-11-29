import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get("classId");
    const facultyId = searchParams.get("facultyId");
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "25", 10));

    const where: any = {};
    if (classId && classId !== "ALL") {
      where.classId = classId;
    } else if (facultyId && facultyId !== "ALL") {
      where.class = { facultyId: facultyId };
    }
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { studentCode: { contains: search } },
        { fullName: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const [total, students] = await Promise.all([
      prisma.student.count({ where }),
      prisma.student.findMany({
        where,
        orderBy: { studentCode: "asc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          class: {
            include: { faculty: true },
          },
          _count: {
            select: { certificateRequests: true },
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      students,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách sinh viên:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải danh sách sinh viên" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const body = await req.json();

    // Hỗ trợ cả import danh sách (array) và tạo từng sinh viên
    if (Array.isArray(body)) {
      let created = 0;
      for (const item of body) {
        if (!item.studentCode || !item.fullName || !item.classId) continue;
        await prisma.student.upsert({
          where: { studentCode: item.studentCode },
          update: item,
          create: item,
        });
        created++;
      }
      return NextResponse.json({
        success: true,
        message: `Đã nạp thành công ${created} sinh viên vào hệ thống`,
      });
    }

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

    if (!studentCode || !classId) {
      return NextResponse.json({ error: "Mã HSSV và Lớp học là bắt buộc" }, { status: 400 });
    }

    const computedFullName = fullName || `${lastName || ""} ${firstName || ""}`.trim();

    const newStudent = await prisma.student.create({
      data: {
        studentCode: studentCode.trim(),
        lastName: lastName ? lastName.trim() : "",
        firstName: firstName ? firstName.trim() : "",
        fullName: computedFullName,
        gender: gender || "Nam",
        dateOfBirth: dateOfBirth ? dateOfBirth.trim() : "",
        citizenId: citizenId ? citizenId.trim() : null,
        email: email ? email.trim() : null,
        phone: phone ? phone.trim() : null,
        address: address ? address.trim() : null,
        status: status || "Đang học",
        note: note ? note.trim() : null,
        classId,
      },
      include: {
        class: {
          include: { faculty: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: "Thêm sinh viên thành công",
      student: newStudent,
    });
  } catch (error: any) {
    console.error("Lỗi thêm sinh viên:", error);
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Mã Sinh viên đã tồn tại trên hệ thống" }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Lỗi hệ thống khi thêm sinh viên" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const body = await req.json();
    const { ids } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: "Vui lòng chọn ít nhất một sinh viên để xóa" },
        { status: 400 }
      );
    }

    const result = await prisma.student.deleteMany({
      where: {
        id: { in: ids },
      },
    });

    return NextResponse.json({
      success: true,
      message: `Đã xóa thành công ${result.count} sinh viên khỏi hệ thống`,
      count: result.count,
    });
  } catch (error: any) {
    console.error("Lỗi xóa nhiều sinh viên:", error);
    return NextResponse.json(
      { error: error.message || "Lỗi hệ thống khi xóa danh sách sinh viên" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const body = await req.json();
    const { ids, status } = body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: "Vui lòng chọn ít nhất một sinh viên để cập nhật" },
        { status: 400 }
      );
    }

    const targetStatus = status || "Ngưng hoạt động";

    const result = await prisma.student.updateMany({
      where: {
        id: { in: ids },
      },
      data: {
        status: targetStatus,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Đã cập nhật trạng thái "${targetStatus}" cho ${result.count} sinh viên thành công`,
      count: result.count,
    });
  } catch (error: any) {
    console.error("Lỗi cập nhật trạng thái hàng loạt:", error);
    return NextResponse.json(
      { error: error.message || "Lỗi hệ thống khi cập nhật trạng thái sinh viên" },
      { status: 500 }
    );
  }
}
