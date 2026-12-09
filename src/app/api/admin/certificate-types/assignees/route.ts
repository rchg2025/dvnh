import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const currentAdmin = await getCurrentAdmin();
  if (!currentAdmin) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }
  if (currentAdmin.role !== "ADMIN") {
    return NextResponse.json({ error: "Chỉ ADMIN mới được phân công thành viên phụ trách" }, { status: 403 });
  }

  const members = await prisma.adminUser.findMany({
    where: { role: "MANAGER", active: true },
    orderBy: { fullName: "asc" },
    select: { id: true, fullName: true, username: true },
  });

  return NextResponse.json({ success: true, members });
}