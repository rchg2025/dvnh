import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const currentAdmin = await getCurrentAdmin();
    if (!currentAdmin) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const certTypeId = searchParams.get("certTypeId");
    const classId = searchParams.get("classId");
    const search = searchParams.get("search")?.trim();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, parseInt(searchParams.get("limit") || "20", 10));

    const where: any = {};

    if (currentAdmin.role !== "ADMIN") {
      where.certificateType = { managers: { some: { id: currentAdmin.id } } };
    }

    if (status && status !== "ALL") {
      where.status = status;
    }

    if (certTypeId && certTypeId !== "ALL") {
      where.certificateTypeId = certTypeId;
    }

    if (classId && classId !== "ALL") {
      where.student = { ...where.student, classId };
    }

    if (search) {
      where.OR = [
        { requestCode: { contains: search } },
        { student: { studentCode: { contains: search } } },
        { student: { fullName: { contains: search } } },
        { purpose: { contains: search } },
        { contactPhone: { contains: search } },
      ];
    }

    const [total, requests] = await Promise.all([
      prisma.certificateRequest.count({ where }),
      prisma.certificateRequest.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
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
      }),
    ]);

    const formatted = requests.map((r) => {
      let files = [];
      try {
        if (r.attachedFiles) files = JSON.parse(r.attachedFiles);
      } catch {}
      return {
        ...r,
        attachedFilesParsed: files,
      };
    });

    return NextResponse.json({
      success: true,
      data: formatted,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách hồ sơ admin:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải danh sách hồ sơ" }, { status: 500 });
  }
}
