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
} from "lucide-react";

export default function AdminSettingsPage() {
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
    senderName: "Hệ thống Dịch Vụ Người Học",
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
    preferredModel: "gemini-2.5-flash",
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

  // 3. School Info state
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
                senderName: parsed.senderName || "Hệ thống Dịch Vụ Người Học",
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

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="text-sm font-medium">Đang tải cấu hình hệ thống...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 w-full max-w-[1600px] mx-auto">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">
          Cài Đặt Hệ Thống & Lưu Trữ
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Cấu hình kết nối Google Team Drive, dịch vụ gửi thư SMTP Gmail và thông tin hiển thị của đơn vị.
        </p>
      </div>

      {/* ================= 1. CẤU HÌNH GOOGLE TEAM DRIVE ================= */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-blue-600 text-lg">▲</span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Cấu hình Google Team Drive (Upload file)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Nhập thông tin Service Account và Folder ID để hệ thống có thể upload và chia sẻ file tài liệu lên Google Drive.
          </p>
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
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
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
              className="w-full px-4 py-3 rounded-xl border border-slate-300 font-mono text-[11px] leading-relaxed focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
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
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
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
          <div className="flex flex-wrap items-center gap-3 pt-2">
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
              Lưu Drive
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
                <Zap className="w-4 h-4 text-blue-600 fill-blue-600" />
              )}
              Kiểm tra Drive
            </button>
          </div>
        </form>
      </div>

      {/* ================= 2. CẤU HÌNH SMTP GMAIL ================= */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-600" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Cấu hình SMTP Gmail (Gửi thư thông báo)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Sử dụng tài khoản Gmail và Mật khẩu ứng dụng (App Password) để hệ thống tự động gửi email xác thực OTP hoặc thông báo.
          </p>
        </div>

        <form onSubmit={handleSaveSmtp} className="space-y-5 text-xs sm:text-sm">
          {/* Row 1: Host & Port */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                SMTP Host
              </label>
              <input
                type="text"
                value={smtpConfig.host}
                onChange={(e) => setSmtpConfig({ ...smtpConfig, host: e.target.value })}
                placeholder="smtp.gmail.com"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                SMTP Port
              </label>
              <input
                type="number"
                value={smtpConfig.port}
                onChange={(e) => setSmtpConfig({ ...smtpConfig, port: Number(e.target.value) })}
                placeholder="465"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Row 2: Sender Name & User */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tên người gửi (Sender Name)
              </label>
              <input
                type="text"
                value={smtpConfig.senderName}
                onChange={(e) => setSmtpConfig({ ...smtpConfig, senderName: e.target.value })}
                placeholder="Hệ thống Dịch Vụ Người Học"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email gửi (SMTP User)
              </label>
              <input
                type="email"
                value={smtpConfig.user}
                onChange={(e) => setSmtpConfig({ ...smtpConfig, user: e.target.value })}
                placeholder="rongcon@rongcon.net"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Row 3: App Password with eye icon */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mật khẩu ứng dụng (App Password)
            </label>
            <div className="relative">
              <input
                type={showSmtpPass ? "text" : "password"}
                value={smtpConfig.pass}
                onChange={(e) => setSmtpConfig({ ...smtpConfig, pass: e.target.value })}
                placeholder="•••• •••• •••• ••••"
                className="w-full px-4 py-2.5 pr-11 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden tracking-wider"
              />
              <button
                type="button"
                onClick={() => setShowSmtpPass(!showSmtpPass)}
                className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                title={showSmtpPass ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showSmtpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              Mật khẩu ứng dụng 16 ký tự được tạo trong phần Bảo mật tài khoản Google (2-Step Verification &gt; App passwords).
            </p>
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
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={smtpSaving}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all disabled:opacity-50"
            >
              {smtpSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Lưu SMTP
            </button>

            <button
              type="button"
              onClick={handleTestSmtp}
              disabled={smtpTesting}
              className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center gap-2 border border-slate-300 shadow-2xs transition-all disabled:opacity-50"
            >
              {smtpTesting ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              ) : (
                <Zap className="w-4 h-4 text-blue-600 fill-blue-600" />
              )}
              Kiểm tra SMTP
            </button>
          </div>
        </form>
      </div>

      {/* ================= 3. GOOGLE GEMINI AI ================= */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  Cấu Hình Google Gemini AI
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 uppercase tracking-wide">
                  Trí Tuệ Nhân Tạo
                </span>
              </div>
              <span className="text-xs text-slate-500">
                Xử lý nhận diện khuôn mặt, trích xuất dữ liệu hồ sơ và các tác vụ thông minh
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {geminiStatus.type === "success" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Gemini Hoạt Động {geminiStatus.activeModel ? `(${geminiStatus.activeModel})` : ""}
              </span>
            ) : geminiStatus.type === "error" ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                <AlertTriangle className="w-3.5 h-3.5" />
                Chưa Kết Nối
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                <Cloud className="w-3.5 h-3.5" />
                Chờ Kiểm Tra
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveGemini} className="space-y-4">
          {/* Gemini API Key */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Gemini API Key <span className="text-rose-500">*</span>
              </label>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-purple-600 hover:text-purple-700 font-semibold inline-flex items-center gap-1"
              >
                Lấy API Key miễn phí tại Google AI Studio
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="relative">
              <input
                type={showGeminiKey ? "text" : "password"}
                value={geminiConfig.apiKey}
                onChange={(e) => setGeminiConfig({ ...geminiConfig, apiKey: e.target.value })}
                placeholder="AIzaSy..."
                className="w-full px-4 py-2.5 pr-11 rounded-xl border border-slate-300 font-mono text-xs focus:ring-2 focus:ring-purple-500 focus:outline-hidden tracking-wider"
              />
              <button
                type="button"
                onClick={() => setShowGeminiKey(!showGeminiKey)}
                className="absolute right-3.5 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                title={showGeminiKey ? "Ẩn khóa" : "Hiện khóa"}
              >
                {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              Khóa API bí mật của Google Gemini để kích hoạt các tính năng AI trong hệ thống.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Preferred Model */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mô hình AI ưu tiên (Preferred Model)
              </label>
              <select
                value={geminiConfig.preferredModel}
                onChange={(e) =>
                  setGeminiConfig({ ...geminiConfig, preferredModel: e.target.value })
                }
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-purple-500 focus:outline-hidden font-medium text-slate-800 bg-white"
              >
                <option value="gemini-2.5-flash">Gemini 2.5 Flash (Mới nhất, siêu nhanh - Khuyên dùng)</option>
                <option value="gemini-2.0-flash">Gemini 2.0 Flash (Thế hệ mới, độ chính xác cao)</option>
                <option value="gemini-1.5-flash">Gemini 1.5 Flash (Cực kỳ ổn định)</option>
                <option value="gemini-1.5-pro">Gemini 1.5 Pro (Xử lý chi tiết chuyên sâu)</option>
              </select>
            </div>

            {/* Auto Fallback Toggle */}
            <div className="flex flex-col justify-center">
              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 cursor-pointer">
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
                    Tự động chuyển đổi model thông minh
                  </span>
                  <span className="text-[11px] text-slate-500 block leading-relaxed mt-0.5">
                    Hệ thống tự động thay đổi model mới nhất hoặc dự phòng nếu model hiện tại quá tải hay thay đổi, đảm bảo ứng dụng luôn hoạt động thông suốt.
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
                    Model đang kết nối: {geminiStatus.activeModel}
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
              Lưu Gemini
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

      {/* ================= 3. THÔNG TIN ĐƠN VỊ & CƠ SỞ ================= */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Thông Tin Đơn Vị Hiển Thị Trên Website
            </h2>
            <span className="text-xs text-slate-500">
              Tên trường, bộ phận tiếp nhận và địa chỉ các cơ sở đào tạo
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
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
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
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

      {/* ================= 4. CƠ SỞ DỮ LIỆU & DEPLOY ================= */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-4">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Cơ Sở Dữ Liệu & Hướng Dẫn Deploy Vercel
            </h2>
            <span className="text-xs text-slate-500">
              Kết nối Database miễn phí (Neon / Supabase PostgreSQL)
            </span>
          </div>
        </div>

        <div className="text-xs sm:text-sm text-slate-600 space-y-3">
          <p>
            Hiện tại hệ thống đang chạy với <strong>SQLite / LibSQL</strong> (tập tin <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">dev.db</code>).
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
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
