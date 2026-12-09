import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth";

export async function GET() {
  try {
    const currentAdmin = await getCurrentAdmin();
    if (!currentAdmin) {
      return NextResponse.json({ error: "Chưa đăng nhập hoặc phiên làm việc đã hết hạn" }, { status: 401 });
    }

    const assignedTypes = currentAdmin.role === "ADMIN"
      ? null
      : await prisma.certificateType.findMany({
          where: { managers: { some: { id: currentAdmin.id } } },
          select: { id: true },
        });
    const requestScope = assignedTypes
      ? { certificateTypeId: { in: assignedTypes.map((type) => type.id) } }
      : {};

    const [
      totalRequests,
      pendingRequests,
      processingRequests,
      approvedRequests,
      rejectedRequests,
      totalStudents,
      totalClasses,
      totalFaculties,
      recentRequests,
      requestsByType,
    ] = await Promise.all([
      prisma.certificateRequest.count({ where: requestScope }),
      prisma.certificateRequest.count({ where: { ...requestScope, status: "PENDING" } }),
      prisma.certificateRequest.count({ where: { ...requestScope, status: "PROCESSING" } }),
      prisma.certificateRequest.count({ where: { ...requestScope, status: "APPROVED" } }),
      prisma.certificateRequest.count({ where: { ...requestScope, status: "REJECTED" } }),
      prisma.student.count(),
      prisma.class.count(),
      prisma.faculty.count(),
      prisma.certificateRequest.findMany({
        where: requestScope,
        take: 8,
        orderBy: { createdAt: "desc" },
        include: {
          certificateType: true,
          student: {
            include: {
              class: true,
            },
          },
        },
      }),
      prisma.certificateRequest.groupBy({
        by: ["certificateTypeId"],
        where: requestScope,
        _count: {
          id: true,
        },
      }),
    ]);

    // Lấy tên các loại giấy tương ứng
    const certTypes = await prisma.certificateType.findMany({
      select: { id: true, name: true, code: true },
    });
    const typeNameMap = new Map(certTypes.map((t) => [t.id, t.name]));

    const chartData = requestsByType.map((r) => ({
      typeId: r.certificateTypeId,
      name: typeNameMap.get(r.certificateTypeId) || "Khác",
      count: r._count.id,
    }));

    return NextResponse.json({
      success: true,
      stats: {
        totalRequests,
        pendingRequests,
        processingRequests,
        approvedRequests,
        rejectedRequests,
        totalStudents,
        totalClasses,
        totalFaculties,
      },
      chartData,
      recentRequests,
    });
  } catch (error: any) {
    console.error("Lỗi lấy thống kê admin:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải số liệu thống kê" }, { status: 500 });
  }
}
