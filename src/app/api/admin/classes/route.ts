import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function GET() {
  try {
    const classes = await prisma.class.findMany({
      orderBy: { code: "asc" },
      include: {
        faculty: true,
        _count: {
          select: { students: true },
        },
      },
    });

    return NextResponse.json({ success: true, classes });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách lớp:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải danh sách lớp" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

    const body = await req.json();
    const { code, name, campus, academicYear, facultyId } = body;

    if (!code || !facultyId) {
      return NextResponse.json({ error: "Mã lớp và Khoa là bắt buộc" }, { status: 400 });
    }

    const newClass = await prisma.class.create({
      data: {
        code: code.trim(),
        name: name ? name.trim() : `Lớp ${code.trim()}`,
        campus: campus ? campus.trim() : null,
        academicYear: academicYear ? academicYear.trim() : null,
        facultyId,
      },
      include: { faculty: true },
    });

    return NextResponse.json({ success: true, message: "Thêm lớp học thành công", class: newClass });
  } catch (error: any) {
    console.error("Lỗi thêm lớp:", error);
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Mã lớp đã tồn tại" }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Lỗi thêm lớp học" }, { status: 500 });
  }
}
