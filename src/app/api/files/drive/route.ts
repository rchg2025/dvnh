import { NextRequest, NextResponse } from "next/server";
import { getGoogleDriveClient } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const fileId = searchParams.get("id");
  const download = searchParams.get("download") === "1";
  const filename = searchParams.get("filename") || "image.jpg";

  if (!fileId) {
    return NextResponse.json({ error: "Thiếu mã file ID" }, { status: 400 });
  }

  try {
    const gDrive = await getGoogleDriveClient();
    if (!gDrive?.drive) {
      return NextResponse.json({ error: "Google Drive chưa được cấu hình" }, { status: 500 });
    }

    // 1. Lấy metadata file
    const meta = await gDrive.drive.files.get({
      fileId,
      fields: "id, name, mimeType, size",
      supportsAllDrives: true,
    });

    const mimeType = meta.data.mimeType || "image/jpeg";
    const actualName = filename || meta.data.name || "image.jpg";

    // 2. Tải binary content từ Google Drive
    const response = await gDrive.drive.files.get(
      {
        fileId,
        alt: "media",
        supportsAllDrives: true,
      },
      { responseType: "arraybuffer" }
    );

    const buffer = Buffer.from(response.data as ArrayBuffer);

    const headers = new Headers();
    headers.set("Content-Type", mimeType);
    headers.set("Content-Length", buffer.length.toString());
    headers.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");

    if (download) {
      headers.set("Content-Disposition", `attachment; filename="${encodeURIComponent(actualName)}"`);
    } else {
      headers.set("Content-Disposition", `inline; filename="${encodeURIComponent(actualName)}"`);
    }

    return new NextResponse(buffer, {
      status: 200,
      headers,
    });
  } catch (error: any) {
    console.error("Lỗi tải file Google Drive qua proxy:", error);
    // Trả về ảnh SVG thông báo nếu có lỗi để UI không bị hiện icon ảnh lỗi
    const errorSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400" fill="#1e293b"><rect width="300" height="400" fill="#0f172a"/><text x="150" y="190" fill="#94a3b8" font-size="13" font-family="sans-serif" text-anchor="middle">Không thể tải ảnh từ Drive</text><text x="150" y="215" fill="#64748b" font-size="11" font-family="sans-serif" text-anchor="middle">${error?.message ? String(error.message).slice(0, 35) : "Vui lòng thử lại"}</text></svg>`;
    return new NextResponse(errorSvg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "no-store",
      },
    });
  }
}
