import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  createBackup,
  listBackups,
  restoreBackup,
  deleteBackup,
  getBackupConfig,
  saveBackupConfig,
} from "@/lib/backup";
import { checkGoogleDriveConnection } from "@/lib/storage";

export async function GET() {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    if (admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Chỉ Quản trị viên (ADMIN) mới có quyền truy cập Sao lưu" }, { status: 403 });
    }

    const [backups, config, driveStatus, studentCount, classCount, facultyCount] = await Promise.all([
      listBackups(),
      getBackupConfig(),
      checkGoogleDriveConnection(),
      prisma.student.count().catch(() => 0),
      prisma.class.count().catch(() => 0),
      prisma.faculty.count().catch(() => 0),
    ]);

    return NextResponse.json({
      success: true,
      backups,
      config,
      driveConnected: driveStatus.connected,
      driveMessage: driveStatus.message,
      dbStats: {
        students: studentCount,
        classes: classCount,
        faculties: facultyCount,
        provider: process.env.DATABASE_URL?.startsWith("postgres") ? "PostgreSQL" : "SQLite / LibSQL",
      },
    });
  } catch (error: any) {
    console.error("Lỗi lấy danh sách sao lưu:", error);
    return NextResponse.json({ error: error.message || "Lỗi hệ thống khi tải danh sách sao lưu" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    if (admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Chỉ Quản trị viên (ADMIN) mới có quyền thực hiện thao tác này" }, { status: 403 });
    }

    const body = await req.json();
    const action = body.action || "create";

    // 1. Tạo bản sao lưu mới
    if (action === "create") {
      const result = await createBackup({ type: body.type || "SQLITE" });
      return NextResponse.json(result);
    }

    // 2. Khôi phục từ bản sao lưu
    if (action === "restore") {
      if (!body.fileName) {
        return NextResponse.json({ error: "Tên file sao lưu là bắt buộc để khôi phục" }, { status: 400 });
      }
      const result = await restoreBackup(body.fileName);
      return NextResponse.json(result);
    }

    // 3. Xóa bản sao lưu
    if (action === "delete") {
      if (!body.fileName) {
        return NextResponse.json({ error: "Tên file sao lưu là bắt buộc để xóa" }, { status: 400 });
      }
      const result = await deleteBackup(body.fileName, body.driveFileId);
      return NextResponse.json(result);
    }

    // 4. Lưu cấu hình lịch trình sao lưu
    if (action === "config") {
      await saveBackupConfig({
        schedule: body.schedule || "daily",
        maxBackups: 10,
        includeUploads: !!body.includeUploads,
      });
      return NextResponse.json({
        success: true,
        message: "Đã cập nhật lịch trình sao lưu tự động thành công! (Lưu tối đa 10 bản mới nhất trên Google Drive)",
      });
    }

    return NextResponse.json({ error: "Hành động không hợp lệ" }, { status: 400 });
  } catch (error: any) {
    console.error("Lỗi xử lý sao lưu:", error);
    return NextResponse.json({ error: error.message || "Lỗi hệ thống khi xử lý sao lưu" }, { status: 500 });
  }
}
