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
  ShieldCheck,
  Server,
  Cloud,
  HelpCircle,
} from "lucide-react";

export default function AdminSettingsPage() {
  const [googleDriveStatus, setGoogleDriveStatus] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [schoolInfo, setSchoolInfo] = useState({
    schoolName: "HỆ THỐNG ĐÀO TẠO CÔNG NGHỆ & DU LỊCH",
    departmentName: "PHÒNG ĐÀO TẠO & CÔNG TÁC NGƯỜI HỌC",
    addressCampus1: "47 Cao Lỗ, Phường Chánh Hưng, TP.HCM",
    addressCampus2: "89-91 Bùi Minh Trực, Phường Bình Đông, TP.HCM",
    addressCampus3: "1022 Tạ Quang Bửu, Phường Bình Đông, TP.HCM",
    addressCampus4: "648/28 Cách Mạng Tháng Tám, Phường Nhiêu Lộc, TP.HCM",
    addressCampus5: "235 Phan Văn Trị, Phường Bình Lợi Trung, TP.HCM",
    hotline: "028.3868.9999",
    email: "dichvunguoidung@truong.edu.vn",
    workingHours: "Thứ 2 - Thứ 6 (Sáng 07:30 - 11:30, Chiều 13:00 - 17:00)",
  });

  useEffect(() => {
    async function loadSettings() {
      setIsLoading(true);
      try {
        const res = await fetch("/api/admin/settings");
        const data = await res.json();
        if (data.success) {
          setGoogleDriveStatus(data.googleDriveStatus);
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

  const handleSaveSchoolInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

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
        setSuccessMsg("Đã lưu thông tin trường học thành công!");
      } else {
        setErrorMsg(data.error || "Lỗi khi lưu thông tin");
      }
    } catch {
      setErrorMsg("Lỗi kết nối tới máy chủ");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="text-sm">Đang tải cấu hình hệ thống...</span>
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
          Cấu hình thông tin cơ sở, kiểm tra kết nối Google Team Drive và cơ sở dữ liệu.
        </p>
      </div>

      {/* ================= GOOGLE TEAM DRIVE STATUS ================= */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xs space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <HardDrive className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Lưu Trữ Google Team Drive / Cloud Storage
              </h2>
              <span className="text-xs text-slate-500">
                Nơi lưu trữ minh chứng sinh viên nộp và giấy xác nhận điện tử
              </span>
            </div>
          </div>

          <div>
            {googleDriveStatus?.connected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Đã kết nối Google Drive
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Đang dùng Bộ nhớ Cục bộ (Local Fallback)
              </span>
            )}
          </div>
        </div>

        <div className="text-xs sm:text-sm text-slate-600 space-y-3">
          <p className="leading-relaxed">
            Hệ thống hỗ trợ <strong>tự động tải file lên Google Team Drive (Shared Drive)</strong> hoặc Google Drive cá nhân thông qua Service Account của Google Cloud.
          </p>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-2">
            <span className="font-bold text-slate-700 block">
              Trạng thái cấu hình hiện tại:
            </span>
            <div className="font-mono text-slate-600 space-y-1">
              <div>• {googleDriveStatus?.message || "Đang kiểm tra kết nối..."}</div>
            </div>
          </div>

          <div className="p-4 bg-blue-50/70 rounded-2xl border border-blue-200 text-xs text-blue-900 space-y-2">
            <span className="font-bold block flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-blue-700" />
              Cách kích hoạt Google Team Drive:
            </span>
            <ol className="list-decimal pl-5 space-y-1.5 text-blue-800">
              <li>
                Tạo một Service Account trên Google Cloud Console và bật <strong>Google Drive API</strong>.
              </li>
              <li>
                Tạo một thư mục trên Google Drive (hoặc Google Team Drive/Bộ nhớ dùng chung) và <strong>chia sẻ quyền &ldquo;Content manager&rdquo; hoặc &ldquo;Editor&rdquo;</strong> cho email của Service Account.
              </li>
              <li>
                Điền 3 biến môi trường vào file <code className="bg-white px-1.5 py-0.5 rounded font-mono">.env</code> (hoặc cấu hình Environment Variables trên Vercel):
                <pre className="bg-slate-900 text-slate-100 p-3 rounded-xl mt-2 overflow-x-auto text-[11px] font-mono leading-relaxed">
GOOGLE_SERVICE_ACCOUNT_EMAIL="your-service-account@project.iam.gserviceaccount.com"&#10;
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvg...-----END PRIVATE KEY-----\n"&#10;
GOOGLE_DRIVE_FOLDER_ID="1AbCdEfGhIjKlMnOpQrStUvWxYz"
                </pre>
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* ================= DATABASE CONFIG ================= */}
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
            Hiện tại hệ thống đang chạy cục bộ với <strong>SQLite / LibSQL</strong> (tập tin <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">dev.db</code>).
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
                Lấy chuỗi kết nối (Connection String) dạng:
                <code className="block bg-slate-900 text-slate-100 p-2.5 rounded-xl font-mono text-[11px] mt-1 overflow-x-auto">
                  postgresql://user:password@ep-cool-db.us-east-2.aws.neon.tech/neondb?sslmode=require
                </code>
              </li>
              <li>
                Dán vào mục <strong>Environment Variables</strong> trên Vercel với tên:
                <strong className="text-slate-900"> DATABASE_URL</strong>.
              </li>
              <li>
                Hệ thống ORM của app đã được thiết kế sẵn để tự động nhận diện cả SQLite và PostgreSQL mà không cần chỉnh sửa code!
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ================= SCHOOL INFORMATION SETTINGS ================= */}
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
              Tên trường, bộ phận tiếp nhận và địa chỉ các cơ sở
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
                Địa chỉ Cơ sở 4, 5 (CMT8)
              </label>
              <input
                type="text"
                value={schoolInfo.addressCampus4 || ""}
                onChange={(e) =>
                  setSchoolInfo({ ...schoolInfo, addressCampus4: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Địa chỉ Cơ sở 6, 7 (Phan Văn Trị)
              </label>
              <input
                type="text"
                value={schoolInfo.addressCampus5 || ""}
                onChange={(e) =>
                  setSchoolInfo({ ...schoolInfo, addressCampus5: e.target.value })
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

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Giờ làm việc & Tiếp nhận hồ sơ trực tiếp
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

          {successMsg && (
            <div className="p-3 bg-emerald-50 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {successMsg}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              {errorMsg}
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center gap-2 disabled:opacity-50 transition-all"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Lưu thay đổi cài đặt
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
