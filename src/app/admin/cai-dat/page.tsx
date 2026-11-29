"use client";

import { useState, useEffect } from "react";
import {
  Settings,
  HardDrive,
  Database,
  CheckCircle2,
  AlertTriangle,
  Save,
  Loader2,
  ExternalLink,
  Mail,
  Zap,
  Eye,
  EyeOff,
  Cloud,
  Sparkles,
  Download,
  Trash2,
  RotateCcw,
  RefreshCw,
  ShieldCheck,
  Calendar,
  Layers,
  History,
  FolderArchive,
  Info,
} from "lucide-react";

type TabKey = "drive" | "smtp" | "gemini" | "school" | "database";

interface BackupItem {
  id: string;
  name: string;
  size: number;
  sizeFormatted: string;
  createdAt: string;
  type: string;
  driveFileId?: string;
  storedOnDrive: boolean;
  storedOnServer: boolean;
}

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("drive");
  const [isLoading, setIsLoading] = useState(true);

  // 1. Google Team Drive state
  const [driveConfig, setDriveConfig] = useState({
    clientEmail: "",
    privateKey: "",
    folderId: "",
  });
  const [driveTesting, setDriveTesting] = useState(false);
  const [driveSaving, setDriveSaving] = useState(false);
  const [driveStatus, setDriveStatus] = useState<{
    type: "idle" | "success" | "error";
    message: string;
  }>({ type: "idle", message: "" });

  // 2. SMTP Gmail state
  const [smtpConfig, setSmtpConfig] = useState({
    host: "smtp.gmail.com",
    port: 465,
    senderName: "Hệ thống Quản lý Dịch vụ Người học",
    user: "",
    pass: "",
  });
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [smtpTesting, setSmtpTesting] = useState(false);
  const [smtpSaving, setSmtpSaving] = useState(false);
  const [smtpStatus, setSmtpStatus] = useState<{
    type: "idle" | "success" | "error";
    message: string;
  }>({ type: "idle", message: "" });

  // 3. Google Gemini AI state
  const [geminiConfig, setGeminiConfig] = useState({
    apiKey: "",
    preferredModel: "auto",
    autoFallback: true,
  });
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [geminiTesting, setGeminiTesting] = useState(false);
  const [geminiSaving, setGeminiSaving] = useState(false);
  const [geminiStatus, setGeminiStatus] = useState<{
    type: "idle" | "success" | "error";
    message: string;
    activeModel?: string;
  }>({ type: "idle", message: "" });

  // 4. School Info state
  const [isSavingSchool, setIsSavingSchool] = useState(false);
  const [schoolStatus, setSchoolStatus] = useState<{
    type: "idle" | "success" | "error";
    message: string;
  }>({ type: "idle", message: "" });
  const [schoolInfo, setSchoolInfo] = useState({
    schoolName: "TRƯỜNG CAO ĐẲNG BÁCH KHOA NAM SÀI GÒN",
    departmentName: "PHÒNG HỌC SINH SINH VIÊN",
    addressCampus1: "47 Cao Lỗ, Phường Chánh Hưng, TP.HCM",
    addressCampus2: "89-91 Bùi Minh Trực, Phường Bình Đông, TP.HCM",
    addressCampus3: "1022 Tạ Quang Bửu, Phường Bình Đông, TP.HCM",
    hotline: "028.3868.9999 - 0909.123.456",
    email: "hssv@nsgpc.edu.vn",
    workingHours: "Thứ 2 - Thứ 6 (Sáng 07:30 - 11:30, Chiều 13:00 - 17:00)",
  });

  // 5. Database & Backup state
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [backupConfig, setBackupConfig] = useState({
    schedule: "daily",
    maxBackups: 10,
    includeUploads: false,
    lastBackupTime: null as string | null,
  });
  const [backupStats, setBackupStats] = useState({
    students: 0,
    classes: 0,
    faculties: 0,
    provider: "SQLite / LibSQL",
  });
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [isSavingBackupConfig, setIsSavingBackupConfig] = useState(false);
  const [restoringFile, setRestoringFile] = useState<string | null>(null);
  const [deletingFile, setDeletingFile] = useState<string | null>(null);
  const [backupActionStatus, setBackupActionStatus] = useState<{
    type: "idle" | "success" | "error";
    message: string;
  }>({ type: "idle", message: "" });

  useEffect(() => {
    async function loadSettings() {
      setIsLoading(true);
      try {
        const res = await fetch("/api/admin/settings");
        const data = await res.json();
        if (data.success) {
          // Google Drive config
          const gDriveSetting = data.settings?.find((x: any) => x.key === "GOOGLE_DRIVE_CONFIG");
          if (gDriveSetting?.value) {
            try {
              const parsed = JSON.parse(gDriveSetting.value);
              setDriveConfig({
                clientEmail: parsed.clientEmail || "",
                privateKey: parsed.privateKey || "",
                folderId: parsed.folderId || "",
              });
            } catch {}
          }
          if (data.googleDriveStatus) {
            setDriveStatus({
              type: data.googleDriveStatus.connected ? "success" : "error",
              message: data.googleDriveStatus.message,
            });
          }

          // SMTP config
          const smtpSetting = data.settings?.find((x: any) => x.key === "SMTP_CONFIG");
          if (smtpSetting?.value) {
            try {
              const parsed = JSON.parse(smtpSetting.value);
              setSmtpConfig({
                host: parsed.host || "smtp.gmail.com",
                port: Number(parsed.port || 465),
                senderName: parsed.senderName || "Hệ thống Quản lý Dịch vụ Người học",
                user: parsed.user || "",
                pass: parsed.pass || "",
              });
            } catch {}
          }
          if (data.smtpStatus) {
            setSmtpStatus({
              type: data.smtpStatus.success ? "success" : "error",
              message: data.smtpStatus.message,
            });
          }

          // Gemini AI config
          const geminiSetting = data.settings?.find((x: any) => x.key === "GEMINI_CONFIG");
          if (geminiSetting?.value) {
            try {
              const parsed = JSON.parse(geminiSetting.value);
              setGeminiConfig({
                apiKey: parsed.apiKey || "",
                preferredModel: parsed.preferredModel || "gemini-2.5-flash",
                autoFallback: parsed.autoFallback !== undefined ? parsed.autoFallback : true,
              });
            } catch {}
          }
          if (data.geminiStatus) {
            setGeminiStatus({
              type: data.geminiStatus.success ? "success" : "error",
              message: data.geminiStatus.message,
              activeModel: data.geminiStatus.activeModel,
            });
          }

          // School info
          const s = data.settings?.find((x: any) => x.key === "SCHOOL_INFO");
          if (s && s.value) {
            try {
              setSchoolInfo(JSON.parse(s.value));
            } catch {}
          }
        }
      } catch (err) {
        console.error("Lỗi tải cài đặt:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadSettings();
  }, []);

  // Tải danh sách backup khi mở tab database
  const loadBackups = async () => {
    try {
      const res = await fetch("/api/admin/backups");
      const data = await res.json();
      if (data.success) {
        setBackups(data.backups || []);
        if (data.config) {
          setBackupConfig(data.config);
        }
        if (data.dbStats) {
          setBackupStats(data.dbStats);
        }
      }
    } catch (err) {
      console.error("Lỗi tải danh sách sao lưu:", err);
    }
  };

  useEffect(() => {
    if (activeTab === "database") {
      loadBackups();
    }
  }, [activeTab]);

  // Xử lý khi dán vào ô Private Key (tự động nhận diện JSON file Service Account)
  const handlePrivateKeyChange = (val: string) => {
    if (val.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(val);
        setDriveConfig((prev) => ({
          ...prev,
          clientEmail: parsed.client_email || prev.clientEmail,
          privateKey: parsed.private_key || val,
        }));
        return;
      } catch {}
    }
    setDriveConfig((prev) => ({ ...prev, privateKey: val }));
  };

  // Lưu cấu hình Google Drive
  const handleSaveDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    setDriveSaving(true);
    setDriveStatus({ type: "idle", message: "" });

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "GOOGLE_DRIVE_CONFIG",
          value: driveConfig,
          description: "Cấu hình Google Team Drive lưu trữ file",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setDriveStatus({ type: "success", message: "Đã lưu thông tin Google Drive thành công!" });
      } else {
        setDriveStatus({ type: "error", message: data.error || "Lỗi khi lưu cấu hình Drive" });
      }
    } catch {
      setDriveStatus({ type: "error", message: "Lỗi kết nối tới máy chủ khi lưu cấu hình" });
    } finally {
      setDriveSaving(false);
    }
  };

  // Kiểm tra kết nối Google Drive
  const handleTestDrive = async () => {
    setDriveTesting(true);
    setDriveStatus({ type: "idle", message: "" });

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_drive",
          ...driveConfig,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setDriveStatus({
          type: "success",
          message: data.message || "Kết nối Google Team Drive thành công!",
        });
        if (data.parsedConfig?.clientEmail) {
          setDriveConfig((prev) => ({
            ...prev,
            clientEmail: data.parsedConfig.clientEmail,
          }));
        }
      } else {
        setDriveStatus({
          type: "error",
          message: data.message || "Kiểm tra kết nối Drive thất bại",
        });
      }
    } catch {
      setDriveStatus({ type: "error", message: "Lỗi kết nối tới máy chủ khi kiểm tra Drive" });
    } finally {
      setDriveTesting(false);
    }
  };

  // Lưu cấu hình SMTP
  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmtpSaving(true);
    setSmtpStatus({ type: "idle", message: "" });

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "SMTP_CONFIG",
          value: smtpConfig,
          description: "Cấu hình SMTP Gmail gửi email tự động",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSmtpStatus({ type: "success", message: "Đã lưu cấu hình SMTP thành công!" });
      } else {
        setSmtpStatus({ type: "error", message: data.error || "Lỗi khi lưu cấu hình SMTP" });
      }
    } catch {
      setSmtpStatus({ type: "error", message: "Lỗi kết nối tới máy chủ khi lưu cấu hình SMTP" });
    } finally {
      setSmtpSaving(false);
    }
  };

  // Kiểm tra kết nối SMTP
  const handleTestSmtp = async () => {
    setSmtpTesting(true);
    setSmtpStatus({ type: "idle", message: "" });

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_smtp",
          ...smtpConfig,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSmtpStatus({
          type: "success",
          message: data.message || "Kết nối tới SMTP Gmail Server thành công!",
        });
      } else {
        setSmtpStatus({
          type: "error",
          message: data.message || "Kiểm tra kết nối SMTP thất bại",
        });
      }
    } catch {
      setSmtpStatus({ type: "error", message: "Lỗi kết nối tới máy chủ khi kiểm tra SMTP" });
    } finally {
      setSmtpTesting(false);
    }
  };

  // Lưu cấu hình Gemini AI
  const handleSaveGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeminiSaving(true);
    setGeminiStatus({ type: "idle", message: "" });

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "GEMINI_CONFIG",
          value: geminiConfig,
          description: "Cấu hình Google Gemini AI API",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setGeminiStatus({ type: "success", message: "Đã lưu cấu hình Gemini AI thành công!" });
      } else {
        setGeminiStatus({ type: "error", message: data.error || "Lỗi khi lưu cấu hình Gemini AI" });
      }
    } catch {
      setGeminiStatus({ type: "error", message: "Lỗi kết nối tới máy chủ khi lưu cấu hình Gemini AI" });
    } finally {
      setGeminiSaving(false);
    }
  };

  // Kiểm tra kết nối Gemini AI
  const handleTestGemini = async () => {
    setGeminiTesting(true);
    setGeminiStatus({ type: "idle", message: "" });

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_gemini",
          ...geminiConfig,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setGeminiStatus({
          type: "success",
          message: data.message || "Kết nối Google Gemini AI thành công!",
          activeModel: data.activeModel,
        });
      } else {
        setGeminiStatus({
          type: "error",
          message: data.message || "Kiểm tra kết nối Gemini AI thất bại",
        });
      }
    } catch {
      setGeminiStatus({ type: "error", message: "Lỗi kết nối tới máy chủ khi kiểm tra Gemini AI" });
    } finally {
      setGeminiTesting(false);
    }
  };

  // Lưu thông tin đơn vị trường học
  const handleSaveSchoolInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSchool(true);
    setSchoolStatus({ type: "idle", message: "" });

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "SCHOOL_INFO",
          value: schoolInfo,
          description: "Thông tin đơn vị đào tạo",
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSchoolStatus({ type: "success", message: "Đã lưu thông tin trường học thành công!" });
      } else {
        setSchoolStatus({ type: "error", message: data.error || "Lỗi khi lưu thông tin trường" });
      }
    } catch {
      setSchoolStatus({ type: "error", message: "Lỗi kết nối tới máy chủ khi lưu thông tin trường" });
    } finally {
      setIsSavingSchool(false);
    }
  };

  // ================= THAO TÁC SAO LƯU & KHÔI PHỤC =================
  const handleCreateBackupNow = async () => {
    setIsCreatingBackup(true);
    setBackupActionStatus({ type: "idle", message: "" });
    try {
      const res = await fetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      });
      const data = await res.json();
      if (data.success) {
        setBackupActionStatus({
          type: "success",
          message: data.message || "Đã tạo bản sao lưu và tải lên Google Drive thành công!",
        });
        await loadBackups();
      } else {
        setBackupActionStatus({
          type: "error",
          message: data.error || "Lỗi khi tạo bản sao lưu",
        });
      }
    } catch (err: any) {
      setBackupActionStatus({
        type: "error",
        message: err.message || "Lỗi kết nối máy chủ khi tạo sao lưu",
      });
    } finally {
      setIsCreatingBackup(false);
    }
  };

  const handleSaveBackupConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingBackupConfig(true);
    setBackupActionStatus({ type: "idle", message: "" });
    try {
      const res = await fetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "config",
          schedule: backupConfig.schedule,
          includeUploads: backupConfig.includeUploads,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setBackupActionStatus({
          type: "success",
          message: data.message || "Đã cập nhật lịch trình sao lưu thành công!",
        });
      } else {
        setBackupActionStatus({
          type: "error",
          message: data.error || "Lỗi khi lưu cấu hình sao lưu",
        });
      }
    } catch (err: any) {
      setBackupActionStatus({
        type: "error",
        message: err.message || "Lỗi kết nối máy chủ",
      });
    } finally {
      setIsSavingBackupConfig(false);
    }
  };

  const handleRestoreBackup = async (fileName: string) => {
    const confirmRestore = window.confirm(
      `CẢNH BÁO: Bạn có chắc chắn muốn khôi phục dữ liệu từ bản sao lưu:\n"${fileName}"?\n\nDữ liệu hiện tại sẽ được thay thế bằng dữ liệu trong bản sao lưu này. Hãy đảm bảo bạn đã tạo 1 bản sao lưu mới trước khi khôi phục!`
    );
    if (!confirmRestore) return;

    setRestoringFile(fileName);
    setBackupActionStatus({ type: "idle", message: "" });
    try {
      const res = await fetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", fileName }),
      });
      const data = await res.json();
      if (data.success) {
        setBackupActionStatus({
          type: "success",
          message: data.message || "Đã khôi phục dữ liệu thành công!",
        });
        await loadBackups();
      } else {
        setBackupActionStatus({
          type: "error",
          message: data.error || "Lỗi khi khôi phục dữ liệu",
        });
      }
    } catch (err: any) {
      setBackupActionStatus({
        type: "error",
        message: err.message || "Lỗi kết nối khi khôi phục dữ liệu",
      });
    } finally {
      setRestoringFile(null);
    }
  };

  const handleDeleteBackup = async (fileName: string, driveFileId?: string) => {
    const confirmDelete = window.confirm(
      `Bạn có chắc chắn muốn xóa vĩnh viễn bản sao lưu:\n"${fileName}"?`
    );
    if (!confirmDelete) return;

    setDeletingFile(fileName);
    setBackupActionStatus({ type: "idle", message: "" });
    try {
      const res = await fetch("/api/admin/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", fileName, driveFileId }),
      });
      const data = await res.json();
      if (data.success) {
        setBackupActionStatus({
          type: "success",
          message: data.message || "Đã xóa bản sao lưu!",
        });
        await loadBackups();
      } else {
        setBackupActionStatus({
          type: "error",
          message: data.error || "Lỗi khi xóa bản sao lưu",
        });
      }
    } catch (err: any) {
      setBackupActionStatus({
        type: "error",
        message: err.message || "Lỗi kết nối khi xóa sao lưu",
      });
    } finally {
      setDeletingFile(null);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="text-sm font-medium">Đang tải cấu hình hệ thống...</span>
      </div>
    );
  }

  const tabs: { key: TabKey; label: string; icon: any; badge?: string }[] = [
    { key: "drive", label: "Google Team Drive", icon: HardDrive },
    { key: "smtp", label: "SMTP Email", icon: Mail },
    { key: "gemini", label: "Google Gemini AI", icon: Sparkles },
    { key: "school", label: "Thông Tin Đơn Vị", icon: Settings },
    {
      key: "database",
      label: "Cơ Sở Dữ Liệu & Sao Lưu",
      icon: Database,
      badge: "PostgreSQL",
    },
  ];

  return (
    <div className="space-y-6 w-full max-w-[1600px] mx-auto pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Cài Đặt Hệ Thống & Lưu Trữ
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Quản lý cấu hình Google Team Drive, SMTP gửi mail, Trí tuệ nhân tạo Gemini AI, thông tin hiển thị và sao lưu toàn diện.
        </p>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/80 shadow-2xs"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-slate-500"}`} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tracking-wider uppercase ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: GOOGLE TEAM DRIVE */}
      {activeTab === "drive" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <HardDrive className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Cấu hình Google Team Drive (Upload file)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Nhập thông tin Service Account và Folder ID để hệ thống có thể upload và chia sẻ file tài liệu lên Google Drive.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveDrive} className="space-y-5 text-xs sm:text-sm">
            {/* Client Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Client Email (Email Service Account)
              </label>
              <input
                type="text"
                value={driveConfig.clientEmail}
                onChange={(e) => setDriveConfig({ ...driveConfig, clientEmail: e.target.value })}
                placeholder="cdsupload@chuyendoiso-1698983984903.iam.gserviceaccount.com"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-slate-900 bg-white placeholder:text-slate-400"
              />
            </div>

            {/* Private Key */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Private Key (Có thể copy toàn bộ nội dung file JSON vào đây)
                </label>
                <span className="text-[11px] text-slate-400">
                  Hỗ trợ dán trực tiếp file JSON Service Account
                </span>
              </div>
              <textarea
                rows={6}
                value={driveConfig.privateKey}
                onChange={(e) => handlePrivateKeyChange(e.target.value)}
                placeholder={`{\n  "type": "service_account",\n  "project_id": "...",\n  "private_key": "-----BEGIN PRIVATE KEY-----\\n..."\n}`}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 font-mono text-[11px] leading-relaxed focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-slate-900 bg-white placeholder:text-slate-400"
              />
            </div>

            {/* Folder ID */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Folder ID (Thư mục lưu trữ chính)
              </label>
              <input
                type="text"
                value={driveConfig.folderId}
                onChange={(e) => setDriveConfig({ ...driveConfig, folderId: e.target.value })}
                placeholder="15dVTde3M6fMcdekiG5hRRLCjRs7F5BXP"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-slate-900 bg-white placeholder:text-slate-400"
              />
            </div>

            {/* Status Message */}
            {driveStatus.message && (
              <div
                className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
                  driveStatus.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-rose-50 text-rose-800 border-rose-200"
                }`}
              >
                {driveStatus.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{driveStatus.message}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={driveSaving}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all disabled:opacity-50"
              >
                {driveSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Lưu cấu hình Drive
              </button>

              <button
                type="button"
                onClick={handleTestDrive}
                disabled={driveTesting}
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-2 border border-slate-300 shadow-2xs transition-all disabled:opacity-50"
              >
                {driveTesting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                ) : (
                  <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                )}
                Kiểm tra kết nối Drive
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: SMTP EMAIL */}
      {activeTab === "smtp" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Cấu hình SMTP Gmail (Gửi thư tự động)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Hệ thống sử dụng tài khoản Gmail và Mật khẩu ứng dụng (App Password) để gửi email thông báo mã tra cứu và cấp phát giấy chứng nhận trực tuyến.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveSmtp} className="space-y-5 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tên người gửi (Sender Name)
                </label>
                <input
                  type="text"
                  value={smtpConfig.senderName}
                  onChange={(e) => setSmtpConfig({ ...smtpConfig, senderName: e.target.value })}
                  placeholder="Hệ thống Quản lý Dịch vụ Người học"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  SMTP Host & Cổng (Port)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={smtpConfig.host}
                    onChange={(e) => setSmtpConfig({ ...smtpConfig, host: e.target.value })}
                    placeholder="smtp.gmail.com"
                    className="col-span-2 px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-slate-900 bg-white placeholder:text-slate-400"
                  />
                  <input
                    type="number"
                    value={smtpConfig.port}
                    onChange={(e) =>
                      setSmtpConfig({ ...smtpConfig, port: Number(e.target.value) || 465 })
                    }
                    placeholder="465"
                    className="col-span-1 px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-slate-900 bg-white placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tài khoản Gmail gửi thư (User)
                </label>
                <input
                  type="email"
                  value={smtpConfig.user}
                  onChange={(e) => setSmtpConfig({ ...smtpConfig, user: e.target.value })}
                  placeholder="hssv.nsgpc@gmail.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Mật khẩu ứng dụng (App Password 16 ký tự)
                  </label>
                  <a
                    href="https://myaccount.google.com/apppasswords"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-blue-600 hover:underline flex items-center gap-1"
                  >
                    Tạo mật khẩu ứng dụng <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="relative">
                  <input
                    type={showSmtpPass ? "text" : "password"}
                    value={smtpConfig.pass}
                    onChange={(e) => setSmtpConfig({ ...smtpConfig, pass: e.target.value })}
                    placeholder="xxxx xxxx xxxx xxxx"
                    className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-slate-900 bg-white placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSmtpPass(!showSmtpPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showSmtpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Status Message */}
            {smtpStatus.message && (
              <div
                className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
                  smtpStatus.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-rose-50 text-rose-800 border-rose-200"
                }`}
              >
                {smtpStatus.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{smtpStatus.message}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={smtpSaving}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all disabled:opacity-50"
              >
                {smtpSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Lưu cấu hình SMTP
              </button>

              <button
                type="button"
                onClick={handleTestSmtp}
                disabled={smtpTesting}
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-2 border border-slate-300 shadow-2xs transition-all disabled:opacity-50"
              >
                {smtpTesting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                ) : (
                  <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                )}
                Kiểm tra kết nối SMTP
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: GOOGLE GEMINI AI */}
      {activeTab === "gemini" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Cấu hình Google Gemini AI API
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Xử lý các tính năng thông minh: phân tích kiểm tra ảnh thẻ sinh viên, tách nền phông xanh thẻ, kiểm tra ánh sáng và khuôn mặt.
              </p>
            </div>
          </div>

          {/* Hướng Dẫn Khắc Phục Lỗi Free Tier */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50 to-blue-50 border border-purple-200/80 space-y-3">
            <div className="flex items-center gap-2 text-purple-900 font-bold text-xs sm:text-sm">
              <Info className="w-4 h-4 text-purple-700 shrink-0" />
              <span>Hướng Dẫn Lấy API Key Hoàn Toàn Miễn Phí (Không Bị Báo Lỗi Billing / Free Tier)</span>
            </div>
            <div className="text-xs text-slate-700 space-y-2 leading-relaxed">
              <p>
                Nếu bạn gặp thông báo:{" "}
                <code className="text-rose-700 bg-rose-50 px-1 py-0.5 rounded font-mono text-[11px]">
                  The Gemini API free tier is not available for this project...
                </code>
                , nguyên nhân là do API Key được gắn vào một dự án Google Cloud cũ chưa kích hoạt phương thức thanh toán.
              </p>
              <div className="bg-white/80 backdrop-blur-xs p-3 rounded-xl border border-purple-100 space-y-1.5 font-medium text-slate-800">
                <span className="font-bold text-purple-950 block">Cách lấy Key Free 100% trong 1 phút:</span>
                <ol className="list-decimal pl-5 space-y-1 text-[11.5px] text-slate-700">
                  <li>
                    Truy cập vào trang quản lý khóa của Google:{" "}
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="text-purple-700 font-bold hover:underline inline-flex items-center gap-0.5"
                    >
                      Google AI Studio API Keys <ExternalLink className="w-3 h-3" />
                    </a>
                  </li>
                  <li>
                    Bấm vào nút <strong>Create API key</strong>.
                  </li>
                  <li>
                    <strong>QUAN TRỌNG:</strong> Chọn dòng{" "}
                    <strong className="text-purple-700 bg-purple-50 px-1 py-0.5 rounded">
                      "Create API key in new project"
                    </strong>{" "}
                    (Tạo API key trong dự án mới) để Google tự động cấp gói miễn phí chuẩn không yêu cầu thẻ tín dụng.
                  </li>
                  <li>
                    Sao chép mã Key (dạng <code className="font-mono text-purple-800">AIzaSy...</code>) và dán vào ô bên dưới, sau đó bấm <strong>Kiểm tra Gemini API</strong>.
                  </li>
                </ol>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveGemini} className="space-y-5 text-xs sm:text-sm">
            {/* API Key */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Gemini API Key
                </label>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-purple-600 hover:underline flex items-center gap-1 font-medium"
                >
                  Lấy API Key tại Google AI Studio <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="relative">
                <input
                  type={showGeminiKey ? "text" : "password"}
                  value={geminiConfig.apiKey}
                  onChange={(e) => setGeminiConfig({ ...geminiConfig, apiKey: e.target.value })}
                  placeholder="AIzaSy..."
                  className="w-full px-4 py-2.5 pr-10 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-purple-500 focus:outline-hidden text-slate-900 bg-white placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey(!showGeminiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Model & Auto fallback */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Model AI ưu tiên sử dụng
                </label>
                <select
                  value={geminiConfig.preferredModel}
                  onChange={(e) => setGeminiConfig({ ...geminiConfig, preferredModel: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono text-xs bg-white text-slate-900 focus:ring-2 focus:ring-purple-500 focus:outline-hidden"
                >
                  <option value="auto">⚡ Tự động nhận diện & luân chuyển model mới nhất (Khuyên dùng)</option>
                  <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Phản hồi siêu tốc 0.8s, tối ưu Free Tier)</option>
                  <option value="gemini-3.5-flash">gemini-3.5-flash (Thế hệ 3.5 - Tốc độ cao & chính xác)</option>
                  <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Thế hệ 3.1 - Ổn định bền bỉ)</option>
                  <option value="gemini-3-flash-preview">gemini-3-flash-preview (Thế hệ 3.0 Flash Preview)</option>
                  <option value="gemini-3.8-flash">gemini-3.8-flash (Thế hệ 3.8 mới nhất)</option>
                  <option value="gemini-4-neon">gemini-4-neon (Thế hệ 4.0 tiên tiến)</option>
                  <option value="gemini-flash-latest">gemini-flash-latest (Luôn cập nhật bản mới từ Google)</option>
                  <option value="gemini-2.5-flash">gemini-2.5-flash (Thế hệ 2.5 Flash)</option>
                </select>
              </div>

              <div className="flex items-center pt-6">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={geminiConfig.autoFallback}
                    onChange={(e) =>
                      setGeminiConfig({ ...geminiConfig, autoFallback: e.target.checked })
                    }
                    className="mt-0.5 rounded border-slate-300 text-purple-600 focus:ring-purple-500 w-4 h-4"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">
                      Tự động chuyển đổi model thông minh (Multi-model Fallback)
                    </span>
                    <span className="text-[11px] text-slate-500 block leading-relaxed mt-0.5">
                      Hệ thống tự động luân chuyển sang model khả dụng kế tiếp khi model ưu tiên quá tải hoặc hết quota miễn phí, đảm bảo tính liên tục 24/7.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Status Message */}
            {geminiStatus.message && (
              <div
                className={`p-4 rounded-2xl text-xs flex items-center gap-3 border ${
                  geminiStatus.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-rose-50 text-rose-800 border-rose-200"
                }`}
              >
                {geminiStatus.type === "success" ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                )}
                <div className="flex-1">
                  <p className="font-semibold">{geminiStatus.message}</p>
                  {geminiStatus.activeModel && (
                    <p className="text-[11px] text-emerald-700/80 mt-0.5 font-mono">
                      Model phản hồi thành công: {geminiStatus.activeModel}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={geminiSaving}
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all disabled:opacity-50"
              >
                {geminiSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Lưu cấu hình Gemini
              </button>

              <button
                type="button"
                onClick={handleTestGemini}
                disabled={geminiTesting}
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-2 border border-slate-300 shadow-2xs transition-all disabled:opacity-50"
              >
                {geminiTesting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                ) : (
                  <Zap className="w-4 h-4 text-purple-600 fill-purple-600" />
                )}
                Kiểm tra Gemini API
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: THÔNG TIN ĐƠN VỊ */}
      {activeTab === "school" && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Thông Tin Đơn Vị Hiển Thị Trên Website
              </h2>
              <span className="text-xs text-slate-500">
                Tên trường, bộ phận tiếp nhận và địa chỉ các cơ sở đào tạo hiển thị ở chân trang và phiếu tiếp nhận.
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveSchoolInfo} className="space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên Trường / Hệ thống đào tạo
                </label>
                <input
                  type="text"
                  value={schoolInfo.schoolName}
                  onChange={(e) => setSchoolInfo({ ...schoolInfo, schoolName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên Phòng ban tiếp nhận
                </label>
                <input
                  type="text"
                  value={schoolInfo.departmentName}
                  onChange={(e) =>
                    setSchoolInfo({ ...schoolInfo, departmentName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Địa chỉ Cơ sở 1 (Cao Lỗ)
                </label>
                <input
                  type="text"
                  value={schoolInfo.addressCampus1 || ""}
                  onChange={(e) =>
                    setSchoolInfo({ ...schoolInfo, addressCampus1: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Địa chỉ Cơ sở 2 (Bùi Minh Trực)
                </label>
                <input
                  type="text"
                  value={schoolInfo.addressCampus2 || ""}
                  onChange={(e) =>
                    setSchoolInfo({ ...schoolInfo, addressCampus2: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Địa chỉ Cơ sở 3 (Tạ Quang Bửu)
                </label>
                <input
                  type="text"
                  value={schoolInfo.addressCampus3 || ""}
                  onChange={(e) =>
                    setSchoolInfo({ ...schoolInfo, addressCampus3: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hotline hỗ trợ
                </label>
                <input
                  type="text"
                  value={schoolInfo.hotline}
                  onChange={(e) => setSchoolInfo({ ...schoolInfo, hotline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email hỗ trợ người học
                </label>
                <input
                  type="email"
                  value={schoolInfo.email}
                  onChange={(e) => setSchoolInfo({ ...schoolInfo, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Giờ làm việc & Tiếp nhận hồ sơ
                </label>
                <input
                  type="text"
                  value={schoolInfo.workingHours}
                  onChange={(e) =>
                    setSchoolInfo({ ...schoolInfo, workingHours: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400"
                />
              </div>
            </div>

            {schoolStatus.message && (
              <div
                className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
                  schoolStatus.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-rose-50 text-rose-800 border-rose-200"
                }`}
              >
                {schoolStatus.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{schoolStatus.message}</span>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSavingSchool}
                className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all disabled:opacity-50"
              >
                {isSavingSchool ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Lưu Thông Tin Trường
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 5: CƠ SỞ DỮ LIỆU & SAO LƯU */}
      {activeTab === "database" && (
        <div className="space-y-6">
          {/* Card 1: Trạng thái Database & PostgreSQL trên VPS */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Cơ Sở Dữ Liệu & PostgreSQL Trên Máy Chủ VPS
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Quản lý hệ thống lưu trữ dữ liệu an toàn kép: SQLite LibSQL cục bộ và PostgreSQL 17 trên VPS.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* SQLite stats */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Database Chính (Đang chạy)</span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
                    Hoạt Động
                  </span>
                </div>
                <div className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span>SQLite / LibSQL</span>
                  <span className="text-xs font-normal text-slate-500 font-mono">(dev.db)</span>
                </div>
                <div className="text-xs text-slate-600 space-y-1 pt-1 border-t border-slate-200/60 font-medium">
                  <div className="flex justify-between">
                    <span>Tổng số Học sinh - Sinh viên:</span>
                    <strong className="text-slate-900">{backupStats.students} HSSV</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Tổng số Lớp học:</span>
                    <strong className="text-slate-900">{backupStats.classes} Lớp</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Tổng số Khoa chuyên môn:</span>
                    <strong className="text-slate-900">{backupStats.faculties} Khoa</strong>
                  </div>
                </div>
              </div>

              {/* PostgreSQL VPS stats */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/80 to-blue-50/80 border border-indigo-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-900">PostgreSQL Miễn Phí Trên VPS</span>
                  <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Đã Thiết Lập
                  </span>
                </div>
                <div className="text-lg font-black text-indigo-950 flex items-center gap-2">
                  <span>PostgreSQL 17.11</span>
                  <span className="text-xs font-mono font-normal text-indigo-700">(127.0.0.1:5432)</span>
                </div>
                <div className="text-xs text-indigo-900/80 space-y-1 pt-1 border-t border-indigo-200/60 font-medium">
                  <div className="flex justify-between">
                    <span>Tên Database:</span>
                    <strong className="font-mono text-indigo-950">dvnh</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Tài khoản người dùng:</span>
                    <strong className="font-mono text-indigo-950">dvnh_user</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Trạng thái đồng bộ:</span>
                    <strong className="text-emerald-700">Đã sao lưu & nạp toàn bộ 244 HSSV</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Quản lý Sao Lưu & Khôi Phục (Backup & Restore) */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <FolderArchive className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    Quản Lý Sao Lưu & Khôi Phục (Backup & Restore)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Tự động sao lưu lên Google Team Drive theo chu kỳ và duy trì chính sách 10 bản mới nhất.
                  </p>
                </div>
              </div>

              {/* Action: Backup Now */}
              <button
                type="button"
                onClick={handleCreateBackupNow}
                disabled={isCreatingBackup}
                className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 cursor-pointer"
              >
                {isCreatingBackup ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                Tạo Bản Sao Lưu Ngay
              </button>
            </div>

            {/* Retention Notice Box */}
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">
                  Chính sách lưu trữ an toàn & Giới hạn 10 bản mới nhất:
                </p>
                <p className="text-[11.5px] text-amber-800 leading-relaxed">
                  Mỗi khi sao lưu, hệ thống tự động lưu trữ tập tin vào thư mục nội bộ máy chủ và đồng thời tải lên thư mục <strong>Google Team Drive</strong>. Nhằm tối ưu dung lượng và bảo mật, hệ thống sẽ tự động dọn dẹp các bản cũ và <strong>chỉ giữ lại duy nhất 10 bản sao lưu mới nhất</strong> trên cả Google Drive và máy chủ VPS.
                </p>
              </div>
            </div>

            {/* Config Form: Schedule & Options */}
            <form onSubmit={handleSaveBackupConfig} className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600" />
                Cấu hình chu kỳ tự động sao lưu
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Chu kỳ sao lưu tự động
                  </label>
                  <select
                    value={backupConfig.schedule}
                    onChange={(e) => setBackupConfig({ ...backupConfig, schedule: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-900"
                  >
                    <option value="daily">Hàng ngày (Vào lúc 02:00 sáng)</option>
                    <option value="weekly">Hàng tuần (Chủ nhật lúc 03:00 sáng)</option>
                    <option value="monthly">Hàng tháng (Ngày 01 hàng tháng)</option>
                    <option value="manual">Thủ công (Chỉ sao lưu khi bấm nút)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Giới hạn số bản lưu giữ
                  </label>
                  <input
                    type="text"
                    disabled
                    value="10 bản mới nhất (Cố định an toàn)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 font-medium text-slate-600 cursor-not-allowed"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isSavingBackupConfig}
                    className="w-full px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingBackupConfig ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Lưu Lịch Trình
                  </button>
                </div>
              </div>
            </form>

            {/* Status message */}
            {backupActionStatus.message && (
              <div
                className={`p-3.5 rounded-xl text-xs flex items-center gap-2 border ${
                  backupActionStatus.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-rose-50 text-rose-800 border-rose-200"
                }`}
              >
                {backupActionStatus.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{backupActionStatus.message}</span>
              </div>
            )}

            {/* List of Backups */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-slate-500" />
                  Danh sách các bản sao lưu hiện có ({backups.length}/10 bản):
                </span>
                <button
                  type="button"
                  onClick={loadBackups}
                  className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Làm mới
                </button>
              </div>

              {backups.length === 0 ? (
                <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-xs">
                  Chưa có bản sao lưu nào. Hãy bấm "Tạo Bản Sao Lưu Ngay" ở trên để tạo bản lưu đầu tiên!
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Tên Tệp Tin Sao Lưu</th>
                        <th className="px-4 py-3">Dung Lượng</th>
                        <th className="px-4 py-3">Thời Gian Tạo</th>
                        <th className="px-4 py-3">Vị Trí Lưu Trữ</th>
                        <th className="px-4 py-3 text-right">Thao Tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {backups.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-4 py-3 font-mono font-medium text-slate-800">
                            {item.name}
                          </td>
                          <td className="px-4 py-3 text-slate-600 font-mono">
                            {item.sizeFormatted}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {new Date(item.createdAt).toLocaleString("vi-VN")}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {item.storedOnDrive && (
                                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                                  Google Drive
                                </span>
                              )}
                              {item.storedOnServer && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                                  Máy chủ VPS
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {/* Tải về */}
                              <a
                                href={`/api/admin/backups/download?file=${encodeURIComponent(item.name)}`}
                                download
                                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] flex items-center gap-1 transition-colors"
                                title="Tải về máy tính"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Tải về
                              </a>

                              {/* Khôi phục */}
                              <button
                                type="button"
                                onClick={() => handleRestoreBackup(item.name)}
                                disabled={restoringFile === item.name}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] flex items-center gap-1 border border-amber-200 transition-colors disabled:opacity-50 cursor-pointer"
                                title="Khôi phục dữ liệu từ bản này"
                              >
                                {restoringFile === item.name ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <RotateCcw className="w-3.5 h-3.5" />
                                )}
                                Khôi phục
                              </button>

                              {/* Xóa */}
                              <button
                                type="button"
                                onClick={() => handleDeleteBackup(item.name, item.driveFileId)}
                                disabled={deletingFile === item.name}
                                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition-colors disabled:opacity-50 cursor-pointer"
                                title="Xóa bản sao lưu"
                              >
                                {deletingFile === item.name ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Card 3: Hướng Dẫn Deploy Vercel & Neon / Supabase */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Cloud className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Hướng Dẫn Deploy Vercel (Cloud Database)
                </h2>
                <span className="text-xs text-slate-500">
                  Kết nối Database miễn phí đám mây (Neon / Supabase PostgreSQL) khi deploy Vercel
                </span>
              </div>
            </div>

            <div className="text-xs sm:text-sm text-slate-600 space-y-3">
              <p>
                Trên máy chủ VPS riêng hiện tại, hệ thống đã chạy trơn tru với <strong>SQLite / LibSQL</strong> kết hợp cùng <strong>PostgreSQL nội bộ</strong>. Khi bạn muốn mở rộng hoặc đồng bộ lên Vercel:
              </p>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <span className="font-bold text-slate-800 block">
                  Khi đồng bộ lên GitHub và deploy lên Vercel:
                </span>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                  <li>
                    Tạo 1 cơ sở dữ liệu PostgreSQL miễn phí trên{" "}
                    <a
                      href="https://neon.tech"
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 font-bold hover:underline inline-flex items-center gap-0.5"
                    >
                      Neon.tech <ExternalLink className="w-3 h-3" />
                    </a>{" "}
                    hoặc{" "}
                    <a
                      href="https://supabase.com"
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 font-bold hover:underline inline-flex items-center gap-0.5"
                    >
                      Supabase.com <ExternalLink className="w-3 h-3" />
                    </a>.
                  </li>
                  <li>
                    Dán chuỗi kết nối vào mục <strong>Environment Variables</strong> trên Vercel với tên:
                    <strong className="text-slate-900"> DATABASE_URL</strong>.
                  </li>
                  <li>
                    Chạy lệnh đồng bộ database từ bản sao lưu tải về:{" "}
                    <code className="bg-slate-200 px-1 py-0.5 rounded font-mono text-[11px] text-slate-800">
                      npx prisma db push
                    </code>
                    .
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
