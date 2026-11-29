import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";
import { checkGoogleDriveConnection } from "@/lib/storage";

export async function GET() {
  try {
    const authed = await isAuthenticated();
    if (!authed) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

    const settings = await prisma.systemSetting.findMany();
    const driveStatus = await checkGoogleDriveConnection();

    return NextResponse.json({
      success: true,
      settings,
      googleDriveStatus: driveStatus,
    });
  } catch (error: any) {
    console.error("Lỗi lấy cài đặt hệ thống:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải cài đặt" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

    const { key, value, description } = await req.json();

    if (!key) {
      return NextResponse.json({ error: "Mã cài đặt (key) là bắt buộc" }, { status: 400 });
    }

    const updated = await prisma.systemSetting.upsert({
      where: { key },
      update: {
        value: typeof value === "object" ? JSON.stringify(value) : String(value),
        description,
      },
      create: {
        key,
        value: typeof value === "object" ? JSON.stringify(value) : String(value),
        description,
      },
    });

    return NextResponse.json({ success: true, message: "Đã lưu cài đặt", setting: updated });
  } catch (error: any) {
    console.error("Lỗi lưu cài đặt:", error);
    return NextResponse.json({ error: error.message || "Lỗi lưu cài đặt" }, { status: 500 });
  }
}
