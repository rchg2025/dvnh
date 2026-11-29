import { google } from "googleapis";
import fs from "fs";
import path from "path";
import { Readable } from "stream";

export interface UploadResult {
  url: string;
  driveFileId?: string;
  name: string;
  size: number;
  type: string;
  storageType: "GOOGLE_DRIVE" | "LOCAL";
}

/**
 * Khởi tạo Google Drive API Client (hỗ trợ Google Team Drive / Shared Drive)
 */
function getGoogleDriveClient() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  let privateKey = process.env.GOOGLE_PRIVATE_KEY;

  if (!clientEmail || !privateKey) {
    return null;
  }

  // Xử lý xuống dòng cho private key từ file .env
  privateKey = privateKey.replace(/\\n/g, "\n");

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/drive"],
  });

  return google.drive({ version: "v3", auth });
}

/**
 * Lưu file lên Google Drive hoặc thư mục lưu trữ cục bộ (Local uploads)
 */
export async function uploadFile(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  subfolderName: "student_docs" | "issued_certs" = "student_docs"
): Promise<UploadResult> {
  const drive = getGoogleDriveClient();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

  // 1. Thử upload lên Google Team Drive nếu đã cấu hình
  if (drive && folderId) {
    try {
      const bufferStream = new Readable();
      bufferStream.push(fileBuffer);
      bufferStream.push(null);

      const response = await drive.files.create({
        requestBody: {
          name: `${Date.now()}_${fileName}`,
          parents: [folderId],
          description: `Tải lên từ Cổng Dịch vụ Người học (${subfolderName})`,
        },
        media: {
          mimeType: mimeType || "application/octet-stream",
          body: bufferStream,
        },
        fields: "id, name, webViewLink, webContentLink",
        supportsAllDrives: true, // Quan trọng: Cho phép Team Drive / Shared Drive
      });

      const fileId = response.data.id!;

      // Cấp quyền chia sẻ công khai cho bất kỳ ai có link (anyone with link can view)
      try {
        await drive.permissions.create({
          fileId: fileId,
          requestBody: {
            role: "reader",
            type: "anyone",
          },
          supportsAllDrives: true,
        });
      } catch (permError) {
        console.warn("Lưu ý: Không thể gán quyền chia sẻ Google Drive (có thể do chính sách tổ chức):", permError);
      }

      // Lấy link xem hoặc tải trực tiếp
      const directUrl =
        response.data.webContentLink ||
        response.data.webViewLink ||
        `https://drive.google.com/file/d/${fileId}/view?usp=sharing`;

      return {
        url: directUrl,
        driveFileId: fileId,
        name: fileName,
        size: fileBuffer.length,
        type: mimeType,
        storageType: "GOOGLE_DRIVE",
      };
    } catch (driveErr) {
      console.error("Lỗi upload lên Google Drive, chuyển sang fallback cục bộ:", driveErr);
    }
  }

  // 2. Fallback: Lưu vào thư mục public/uploads cục bộ
  const uploadDir = path.join(process.cwd(), "public", "uploads", subfolderName);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const safeFileName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const filePath = path.join(uploadDir, safeFileName);
  fs.writeFileSync(filePath, fileBuffer);

  const localUrl = `/uploads/${subfolderName}/${safeFileName}`;

  return {
    url: localUrl,
    name: fileName,
    size: fileBuffer.length,
    type: mimeType,
    storageType: "LOCAL",
  };
}

/**
 * Kiểm tra trạng thái kết nối Google Drive
 */
export async function checkGoogleDriveConnection(): Promise<{
  connected: boolean;
  message: string;
  folderName?: string;
}> {
  const drive = getGoogleDriveClient();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

  if (!drive || !folderId) {
    return {
      connected: false,
      message: "Chưa cấu hình GOOGLE_SERVICE_ACCOUNT_EMAIL, PRIVATE_KEY hoặc FOLDER_ID trong .env",
    };
  }

  try {
    const res = await drive.files.get({
      fileId: folderId,
      fields: "id, name, driveId",
      supportsAllDrives: true,
    });

    return {
      connected: true,
      message: `Đã kết nối thành công tới Google Team Drive: "${res.data.name}"`,
      folderName: res.data.name || undefined,
    };
  } catch (error: any) {
    return {
      connected: false,
      message: `Kết nối Google Drive thất bại: ${error.message || "Lỗi xác thực"}`,
    };
  }
}
