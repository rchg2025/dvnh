import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function GET() {
  try {
    const faculties = await prisma.faculty.findMany({
      orderBy: { code: "asc" },
      include: {
        classes: {
          include: {
            _count: { select: { students: true } },
          },
          orderBy: { code: "asc" },
        },
        _count: {
          select: { classes: true },
        },
      },
    });

    return NextResponse.json({ success: true, faculties });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách khoa:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải danh sách khoa" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

    const body = await req.json();
    const { code, name, description, email, phone, office } = body;

    if (!code || !name) {
      return NextResponse.json({ error: "Mã khoa và Tên khoa là bắt buộc" }, { status: 400 });
    }

    const newFaculty = await prisma.faculty.create({
      data: {
        code: code.trim(),
        name: name.trim(),
        description: description?.trim() || null,
        email: email?.trim() || null,
        phone: phone?.trim() || null,
        office: office?.trim() || null,
      },
    });

    return NextResponse.json({ success: true, message: "Thêm khoa thành công", faculty: newFaculty });
  } catch (error: any) {
    console.error("Lỗi thêm khoa:", error);
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Mã khoa đã tồn tại" }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Lỗi thêm khoa" }, { status: 500 });
  }
}
