import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import fs from "fs";
import path from "path";

const BACKUP_DIR = path.join(process.cwd(), "backups");

export async function GET(req: NextRequest) {
  try {
    const admin = await getCurrentAdmin();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const file = searchParams.get("file");

    if (!file || file.includes("..") || file.includes("/")) {
      return NextResponse.json({ error: "Tên file không hợp lệ" }, { status: 400 });
    }

    const filePath = path.join(BACKUP_DIR, file);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: "Không tìm thấy file sao lưu trên máy chủ" }, { status: 404 });
    }

    const fileBuffer = fs.readFileSync(filePath);

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Disposition": `attachment; filename="${file}"`,
        "Content-Type": "application/octet-stream",
        "Content-Length": fileBuffer.length.toString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: "Lỗi tải file sao lưu" }, { status: 500 });
  }
}
