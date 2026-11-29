import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth";
import { checkGoogleDriveConnection, parseGoogleDriveConfig } from "@/lib/storage";
import { testSmtpConnection } from "@/lib/mail";
import { testGeminiConnection } from "@/lib/gemini";

export async function GET() {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    if (admin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Chỉ Quản trị viên (ADMIN) mới có quyền truy cập Cài đặt & Google Drive" },
        { status: 403 }
      );
    }

    const settings = await prisma.systemSetting.findMany();
    const driveStatus = await checkGoogleDriveConnection();
    const smtpStatus = await testSmtpConnection();
    const geminiStatus = await testGeminiConnection();

    return NextResponse.json({
      success: true,
      settings,
      googleDriveStatus: driveStatus,
      smtpStatus: smtpStatus,
      geminiStatus: geminiStatus,
    });
  } catch (error: any) {
    console.error("Lỗi lấy cài đặt hệ thống:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi tải cài đặt" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    if (admin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Chỉ Quản trị viên (ADMIN) mới có quyền chỉnh sửa Cài đặt & Google Drive" },
        { status: 403 }
      );
    }

    const body = await req.json();

    // 1. Kiểm tra kết nối Google Drive (không bắt buộc phải lưu trước)
    if (body.action === "test_drive") {
      const config = parseGoogleDriveConfig(
        body.clientEmail || "",
        body.privateKey || "",
        body.folderId || ""
      );
      const result = await checkGoogleDriveConnection(config);
      return NextResponse.json({
        success: result.connected,
        message: result.message,
        folderName: result.folderName,
        parsedConfig: {
          clientEmail: config.clientEmail,
          folderId: config.folderId,
        },
      });
    }

    // 2. Kiểm tra kết nối SMTP Gmail
    if (body.action === "test_smtp") {
      const result = await testSmtpConnection({
        host: body.host || "smtp.gmail.com",
        port: Number(body.port || 465),
        user: body.user || "",
        pass: body.pass || "",
        senderName: body.senderName || "",
      });
      return NextResponse.json(result);
    }

    // 3. Kiểm tra kết nối Gemini AI API
    if (body.action === "test_gemini") {
      const result = await testGeminiConnection({
        apiKey: body.apiKey || "",
        preferredModel: body.preferredModel || "gemini-2.5-flash",
      });
      return NextResponse.json(result);
    }

    // 3. Lưu cài đặt thông thường (key, value)
    const { key, value, description } = body;
    if (!key) {
      return NextResponse.json({ error: "Mã cài đặt (key) là bắt buộc" }, { status: 400 });
    }

    let finalValue = typeof value === "object" ? JSON.stringify(value) : String(value);

    // Tự động phân tích JSON nếu lưu cấu hình Google Drive
    if (key === "GOOGLE_DRIVE_CONFIG" && typeof value === "object") {
      const parsed = parseGoogleDriveConfig(
        value.clientEmail || "",
        value.privateKey || "",
        value.folderId || ""
      );
      finalValue = JSON.stringify(parsed);
    }

    const updated = await prisma.systemSetting.upsert({
      where: { key },
      update: {
        value: finalValue,
        description,
      },
      create: {
        key,
        value: finalValue,
        description,
      },
    });

    return NextResponse.json({ success: true, message: "Đã lưu cài đặt", setting: updated });
  } catch (error: any) {
    console.error("Lỗi lưu cài đặt:", error);
    return NextResponse.json({ error: error.message || "Lỗi lưu cài đặt" }, { status: 500 });
  }
}
