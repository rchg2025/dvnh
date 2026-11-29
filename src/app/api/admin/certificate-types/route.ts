import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function GET() {
  try {
    const types = await prisma.certificateType.findMany({
      orderBy: { order: "asc" },
      include: {
        _count: {
          select: { requests: true },
        },
      },
    });

    const parsed = types.map((t) => {
      let docs: string[] = [];
      try {
        if (t.requiredDocs) docs = JSON.parse(t.requiredDocs);
      } catch {
        docs = t.requiredDocs ? [t.requiredDocs] : [];
      }
      return { ...t, requiredDocsList: docs };
    });

    return NextResponse.json({ success: true, certificateTypes: parsed });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách loại giấy tờ:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải danh sách loại giấy tờ" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

    const body = await req.json();
    const { code, name, description, processingDays, fee, requiredDocsList, templateNote, isActive, order } = body;

    if (!code || !name) {
      return NextResponse.json({ error: "Mã loại giấy và Tên loại giấy là bắt buộc" }, { status: 400 });
    }

    const newType = await prisma.certificateType.create({
      data: {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        description: description?.trim() || null,
        processingDays: parseInt(processingDays, 10) || 1,
        fee: parseFloat(fee) || 0,
        requiredDocs: Array.isArray(requiredDocsList) ? JSON.stringify(requiredDocsList) : null,
        templateNote: templateNote?.trim() || null,
        isActive: isActive !== false,
        order: parseInt(order, 10) || 0,
      },
    });

    return NextResponse.json({ success: true, message: "Thêm loại giấy thành công", certificateType: newType });
  } catch (error: any) {
    console.error("Lỗi thêm loại giấy tờ:", error);
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Mã loại giấy đã tồn tại" }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Lỗi thêm loại giấy tờ" }, { status: 500 });
  }
}
