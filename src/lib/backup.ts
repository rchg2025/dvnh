import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { prisma } from "@/lib/db";
import { getGoogleDriveClient } from "@/lib/storage";

export interface BackupItem {
  id: string;
  name: string;
  size: number;
  sizeFormatted: string;
  createdAt: string;
  source: "GOOGLE_DRIVE" | "LOCAL" | "BOTH";
  driveFileId?: string;
  type: "SQLITE" | "POSTGRES" | "ZIP";
}

export interface BackupConfig {
  schedule: "daily" | "weekly" | "monthly" | "none";
  maxBackups: number;
  lastBackupAt?: string;
  includeUploads?: boolean;
}

const BACKUP_DIR = path.join(process.cwd(), "backups");

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function ensureBackupDir() {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

/**
 * Lấy cấu hình sao lưu từ SystemSetting
 */
export async function getBackupConfig(): Promise<BackupConfig> {
  const defaultCfg: BackupConfig = {
    schedule: "daily",
    maxBackups: 10,
    includeUploads: false,
  };

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "BACKUP_CONFIG" },
    });
    if (setting?.value) {
      const parsed = JSON.parse(setting.value);
      return { ...defaultCfg, ...parsed };
    }
  } catch (err) {
    console.error("Lỗi đọc cấu hình backup:", err);
  }

  return defaultCfg;
}

/**
 * Lưu cấu hình sao lưu
 */
export async function saveBackupConfig(config: Partial<BackupConfig>): Promise<void> {
  const current = await getBackupConfig();
  const updated = { ...current, ...config };

  await prisma.systemSetting.upsert({
    where: { key: "BACKUP_CONFIG" },
    update: {
      value: JSON.stringify(updated),
      description: "Cấu hình lịch trình và lưu trữ sao lưu dữ liệu tự động",
    },
    create: {
      key: "BACKUP_CONFIG",
      value: JSON.stringify(updated),
      description: "Cấu hình lịch trình và lưu trữ sao lưu dữ liệu tự động",
    },
  });
}

/**
 * Tạo bản sao lưu mới (Database SQLite & thông tin sao lưu)
 * và tải lên Google Drive nếu đã cấu hình, áp dụng chính sách giữ tối đa 10 bản mới nhất
 */
export async function createBackup(options: {
  type?: "SQLITE" | "POSTGRES";
  note?: string;
} = {}): Promise<{
  success: boolean;
  fileName: string;
  size: number;
  driveFileId?: string;
  message: string;
}> {
  ensureBackupDir();
  const timestamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace("T", "_")
    .replace(/\..+/, "");

  const fileName = `dvnh_backup_${options.type || "db"}_${timestamp}.db`;
  const targetPath = path.join(BACKUP_DIR, fileName);

  // 1. Sao chép SQLite file hiện tại
  const sourceDbPath = path.join(process.cwd(), "prisma", "dev.db");
  if (!fs.existsSync(sourceDbPath)) {
    // Thử đường dẫn tuyệt đối VPS
    const vpsPath = "/var/www/dvnh/prisma/dev.db";
    if (fs.existsSync(vpsPath)) {
      fs.copyFileSync(vpsPath, targetPath);
    } else {
      throw new Error("Không tìm thấy tệp cơ sở dữ liệu để sao lưu!");
    }
  } else {
    fs.copyFileSync(sourceDbPath, targetPath);
  }

  const stat = fs.statSync(targetPath);
  let driveFileId: string | undefined = undefined;

  // 2. Tải lên Google Drive nếu đã kết nối
  try {
    const gDrive = await getGoogleDriveClient();
    if (gDrive?.drive && gDrive.folderId) {
      const fileBuffer = fs.readFileSync(targetPath);
      const bufferStream = new Readable();
      bufferStream.push(fileBuffer);
      bufferStream.push(null);

      const res = await gDrive.drive.files.create({
        requestBody: {
          name: fileName,
          parents: [gDrive.folderId],
          description: `DVNH_BACKUP | Bản sao lưu cơ sở dữ liệu hệ thống DVNH (${new Date().toLocaleString("vi-VN")})`,
        },
        media: {
          mimeType: "application/x-sqlite3",
          body: bufferStream,
        },
        fields: "id, name",
        supportsAllDrives: true,
      });

      driveFileId = res.data.id || undefined;
    }
  } catch (driveErr) {
    console.warn("Lỗi tải sao lưu lên Google Drive (vẫn giữ bản sao lưu cục bộ):", driveErr);
  }

  // 3. Thực thi chính sách chỉ giữ lại 10 bản sao lưu mới nhất
  await pruneOldBackups(10);

  // 4. Cập nhật thời điểm sao lưu cuối
  await saveBackupConfig({ lastBackupAt: new Date().toISOString() });

  return {
    success: true,
    fileName,
    size: stat.size,
    driveFileId,
    message: driveFileId
      ? `Đã tạo bản sao lưu thành công và đồng bộ lên Google Drive! (Lưu tối đa 10 bản mới nhất)`
      : `Đã tạo bản sao lưu cục bộ an toàn (${formatBytes(stat.size)}).`,
  };
}

/**
 * Quét và xóa các bản sao lưu cũ hơn bản thứ 10 trên cả local và Google Drive
 */
export async function pruneOldBackups(maxKeep: number = 10): Promise<void> {
  // 1. Quét local
  ensureBackupDir();
  try {
    const files = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith("dvnh_backup_"));
    const sortedFiles = files
      .map((f) => {
        const full = path.join(BACKUP_DIR, f);
        return { name: f, time: fs.statSync(full).mtimeMs, full };
      })
      .sort((a, b) => b.time - a.time);

    if (sortedFiles.length > maxKeep) {
      const toDelete = sortedFiles.slice(maxKeep);
      for (const item of toDelete) {
        try {
          fs.unlinkSync(item.full);
          console.log(`[Backup Prune] Đã xóa bản sao lưu cũ cục bộ: ${item.name}`);
        } catch {}
      }
    }
  } catch (err) {
    console.warn("Lỗi dọn dẹp sao lưu cũ cục bộ:", err);
  }

  // 2. Quét trên Google Drive
  try {
    const gDrive = await getGoogleDriveClient();
    if (gDrive?.drive && gDrive.folderId) {
      const res = await gDrive.drive.files.list({
        q: `'${gDrive.folderId}' in parents and name contains 'dvnh_backup_' and trashed = false`,
        fields: "files(id, name, createdTime)",
        orderBy: "createdTime desc",
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
        pageSize: 50,
      });

      const driveFiles = res.data.files || [];
      if (driveFiles.length > maxKeep) {
        const toDeleteDrive = driveFiles.slice(maxKeep);
        for (const f of toDeleteDrive) {
          if (f.id) {
            try {
              await gDrive.drive.files.delete({
                fileId: f.id,
                supportsAllDrives: true,
              });
              console.log(`[Backup Prune] Đã xóa bản sao lưu cũ trên Google Drive: ${f.name} (${f.id})`);
            } catch {}
          }
        }
      }
    }
  } catch (driveErr) {
    console.warn("Lỗi dọn dẹp sao lưu cũ trên Google Drive:", driveErr);
  }
}

/**
 * Lấy danh sách các bản sao lưu hiện có (kết hợp cả Local và Google Drive)
 */
export async function listBackups(): Promise<BackupItem[]> {
  ensureBackupDir();
  const backupMap = new Map<string, BackupItem>();

  // 1. Đọc từ thư mục Local
  try {
    const localFiles = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith("dvnh_backup_") || f.endsWith(".db") || f.endsWith(".sql"));
    for (const f of localFiles) {
      const full = path.join(BACKUP_DIR, f);
      const stat = fs.statSync(full);
      backupMap.set(f, {
        id: f,
        name: f,
        size: stat.size,
        sizeFormatted: formatBytes(stat.size),
        createdAt: stat.mtime.toISOString(),
        source: "LOCAL",
        type: f.endsWith(".sql") ? "POSTGRES" : f.endsWith(".zip") ? "ZIP" : "SQLITE",
      });
    }
  } catch (err) {
    console.warn("Lỗi đọc thư mục sao lưu cục bộ:", err);
  }

  // 2. Đọc từ Google Drive
  try {
    const gDrive = await getGoogleDriveClient();
    if (gDrive?.drive && gDrive.folderId) {
      const res = await gDrive.drive.files.list({
        q: `'${gDrive.folderId}' in parents and name contains 'dvnh_backup_' and trashed = false`,
        fields: "files(id, name, size, createdTime)",
        orderBy: "createdTime desc",
        supportsAllDrives: true,
        includeItemsFromAllDrives: true,
        pageSize: 30,
      });

      const driveFiles = res.data.files || [];
      for (const df of driveFiles) {
        if (!df.name) continue;
        const existing = backupMap.get(df.name);
        const sz = Number(df.size || 0);

        if (existing) {
          existing.source = "BOTH";
          existing.driveFileId = df.id || undefined;
        } else {
          backupMap.set(df.name, {
            id: df.id || df.name,
            name: df.name,
            size: sz,
            sizeFormatted: formatBytes(sz),
            createdAt: df.createdTime || new Date().toISOString(),
            source: "GOOGLE_DRIVE",
            driveFileId: df.id || undefined,
            type: df.name.endsWith(".sql") ? "POSTGRES" : df.name.endsWith(".zip") ? "ZIP" : "SQLITE",
          });
        }
      }
    }
  } catch (driveErr) {
    console.warn("Lỗi đọc danh sách sao lưu từ Google Drive:", driveErr);
  }

  // Sắp xếp thời gian giảm dần (mới nhất lên đầu)
  return Array.from(backupMap.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

/**
 * Khôi phục cơ sở dữ liệu từ file sao lưu
 */
export async function restoreBackup(fileName: string): Promise<{
  success: boolean;
  message: string;
}> {
  ensureBackupDir();
  let localPath = path.join(BACKUP_DIR, fileName);

  // Nếu file chưa có ở local nhưng có trên Google Drive, tải về local trước
  if (!fs.existsSync(localPath)) {
    try {
      const gDrive = await getGoogleDriveClient();
      if (gDrive?.drive && gDrive.folderId) {
        const search = await gDrive.drive.files.list({
          q: `'${gDrive.folderId}' in parents and name = '${fileName}' and trashed = false`,
          fields: "files(id, name)",
          supportsAllDrives: true,
          includeItemsFromAllDrives: true,
        });

        const fileObj = search.data.files?.[0];
        if (fileObj?.id) {
          const dl = await gDrive.drive.files.get(
            { fileId: fileObj.id, alt: "media", supportsAllDrives: true },
            { responseType: "arraybuffer" }
          );
          fs.writeFileSync(localPath, Buffer.from(dl.data as ArrayBuffer));
        }
      }
    } catch (err) {
      console.error("Lỗi tải bản sao lưu từ Google Drive về để khôi phục:", err);
    }
  }

  if (!fs.existsSync(localPath)) {
    throw new Error(`Không tìm thấy file sao lưu "${fileName}" để khôi phục.`);
  }

  // 1. Sao lưu dự phòng database hiện tại trước khi khôi phục đè
  const targetDbPath = path.join(process.cwd(), "prisma", "dev.db");
  const preRestoreBackup = path.join(BACKUP_DIR, `pre_restore_${Date.now()}.db`);
  if (fs.existsSync(targetDbPath)) {
    fs.copyFileSync(targetDbPath, preRestoreBackup);
  }

  // 2. Khôi phục ghi đè
  fs.copyFileSync(localPath, targetDbPath);

  // Thử ghi đè cả đường dẫn VPS nếu đang chạy trên VPS
  const vpsDbPath = "/var/www/dvnh/prisma/dev.db";
  if (fs.existsSync(vpsDbPath)) {
    fs.copyFileSync(localPath, vpsDbPath);
  }

  return {
    success: true,
    message: `Đã khôi phục cơ sở dữ liệu thành công từ bản sao lưu "${fileName}"!`,
  };
}

/**
 * Xóa bản sao lưu
 */
export async function deleteBackup(fileName: string, driveFileId?: string): Promise<{
  success: boolean;
  message: string;
}> {
  ensureBackupDir();
  const localPath = path.join(BACKUP_DIR, fileName);
  let localDeleted = false;
  let driveDeleted = false;

  if (fs.existsSync(localPath)) {
    try {
      fs.unlinkSync(localPath);
      localDeleted = true;
    } catch {}
  }

  if (driveFileId) {
    try {
      const gDrive = await getGoogleDriveClient();
      if (gDrive?.drive) {
        await gDrive.drive.files.delete({
          fileId: driveFileId,
          supportsAllDrives: true,
        });
        driveDeleted = true;
      }
    } catch {}
  }

  return {
    success: true,
    message: `Đã xóa bản sao lưu "${fileName}" (Local: ${localDeleted ? "Đã xóa" : "Không có"}, Drive: ${driveDeleted ? "Đã xóa" : "Không có"}).`,
  };
}
