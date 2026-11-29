import { google } from "googleapis";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { prisma } from "@/lib/db";

export interface UploadResult {
  url: string;
  driveFileId?: string;
  name: string;
  size: number;
  type: string;
  storageType: "GOOGLE_DRIVE" | "LOCAL";
}

export interface GoogleDriveConfig {
  clientEmail: string;
  privateKey: string;
  folderId: string;
}

/**
 * Phân tích và trích xuất cấu hình Google Drive từ chuỗi (hỗ trợ dán cả JSON file Service Account)
 */
export function parseGoogleDriveConfig(
  clientEmailInput: string,
  privateKeyInput: string,
  folderIdInput: string
): GoogleDriveConfig {
  let clientEmail = (clientEmailInput || "").trim();
  let privateKey = (privateKeyInput || "").trim();
  let folderId = (folderIdInput || "").trim();

  // Kiểm tra nếu người dùng dán toàn bộ file JSON Service Account vào ô Private Key hoặc Client Email
  const jsonCandidate = privateKey.startsWith("{")
    ? privateKey
    : clientEmail.startsWith("{")
    ? clientEmail
    : null;

  if (jsonCandidate) {
    try {
      const parsed = JSON.parse(jsonCandidate);
      if (parsed.client_email) clientEmail = parsed.client_email;
      if (parsed.private_key) privateKey = parsed.private_key;
    } catch {}
  }

  // Chuẩn hóa ký tự xuống dòng của private key
  if (privateKey) {
    privateKey = privateKey.replace(/\\n/g, "\n");
  }

  return { clientEmail, privateKey, folderId };
}

/**
 * Lấy cấu hình Google Drive từ DB (SystemSetting) hoặc fallback sang process.env
 */
export async function getGoogleDriveConfig(): Promise<GoogleDriveConfig> {
  let clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "";
  let privateKey = process.env.GOOGLE_PRIVATE_KEY || "";
  let folderId = process.env.GOOGLE_DRIVE_FOLDER_ID || "";

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "GOOGLE_DRIVE_CONFIG" },
    });

    if (setting?.value) {
      const parsed = JSON.parse(setting.value);
      if (parsed.clientEmail) clientEmail = parsed.clientEmail;
      if (parsed.privateKey) privateKey = parsed.privateKey;
      if (parsed.folderId) folderId = parsed.folderId;
    }
  } catch (err) {
    console.error("Lỗi đọc cấu hình Google Drive từ database:", err);
  }

  return parseGoogleDriveConfig(clientEmail, privateKey, folderId);
}

/**
 * Khởi tạo Google Drive API Client (hỗ trợ Google Team Drive / Shared Drive)
 */
export async function getGoogleDriveClient(customConfig?: Partial<GoogleDriveConfig>) {
  const config = customConfig
    ? parseGoogleDriveConfig(
        customConfig.clientEmail || "",
        customConfig.privateKey || "",
        customConfig.folderId || ""
      )
    : await getGoogleDriveConfig();

  if (!config.clientEmail || !config.privateKey) {
    return null;
  }

  const auth = new google.auth.JWT({
    email: config.clientEmail,
    key: config.privateKey,
    scopes: ["https://www.googleapis.com/auth/drive"],
  });

  return {
    drive: google.drive({ version: "v3", auth }),
    folderId: config.folderId,
  };
}

/**
 * Lưu file lên Google Drive hoặc thư mục lưu trữ cục bộ (Local uploads)
 */
export async function uploadFile(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  subfolderName: "student_docs" | "issued_certs" | "student_cards" = "student_docs"
): Promise<UploadResult> {
  const gDrive = await getGoogleDriveClient();

  // 1. Thử upload lên Google Team Drive nếu đã cấu hình
  if (gDrive?.drive && gDrive.folderId) {
    try {
      const bufferStream = new Readable();
      bufferStream.push(fileBuffer);
      bufferStream.push(null);

      const response = await gDrive.drive.files.create({
        requestBody: {
          name: `${Date.now()}_${fileName}`,
          parents: [gDrive.folderId],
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
        await gDrive.drive.permissions.create({
          fileId: fileId,
          requestBody: {
            role: "reader",
            type: "anyone",
          },
          supportsAllDrives: true,
        });
      } catch (permError) {
        console.warn("Lưu ý: Không thể gán quyền chia sẻ Google Drive:", permError);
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
export async function checkGoogleDriveConnection(customConfig?: Partial<GoogleDriveConfig>): Promise<{
  connected: boolean;
  message: string;
  folderName?: string;
}> {
  const gDrive = await getGoogleDriveClient(customConfig);

  if (!gDrive?.drive || !gDrive.folderId) {
    return {
      connected: false,
      message: "Chưa nhập Email Service Account, Private Key hoặc Folder ID.",
    };
  }

  try {
    const res = await gDrive.drive.files.get({
      fileId: gDrive.folderId,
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
      message: `Kết nối Google Drive thất bại: ${error.message || "Lỗi xác thực hoặc không có quyền truy cập Thư mục"}`,
    };
  }
}
