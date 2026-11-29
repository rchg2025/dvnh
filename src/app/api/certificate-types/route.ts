import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const types = await prisma.certificateType.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });

    const parsedTypes = types.map((t) => {
      let docs: string[] = [];
      try {
        if (t.requiredDocs) docs = JSON.parse(t.requiredDocs);
      } catch {
        docs = t.requiredDocs ? [t.requiredDocs] : [];
      }
      return {
        ...t,
        requiredDocsList: docs,
      };
    });

    return NextResponse.json({ success: true, certificateTypes: parsedTypes });
  } catch (error: any) {
    console.error("Lỗi lấy danh mục loại giấy:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải danh mục giấy tờ" }, { status: 500 });
  }
}
