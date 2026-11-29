"use client";

import { useState, useEffect } from "react";
import {
  IdCard,
  Search,
  Filter,
  Download,
  Eye,
  CheckCircle2,
  Printer,
  XCircle,
  Loader2,
  Calendar,
  User,
  GraduationCap,
  ExternalLink,
  Trash2,
  AlertCircle,
  X,
  FileCheck2,
  RefreshCw,
  Mail,
} from "lucide-react";

interface CardPhotoItem {
  id: string;
  studentCode: string;
  studentName: string;
  className?: string;
  facultyName?: string;
  campusName?: string;
  phone?: string;
  email?: string;
  originalUrl: string;
  croppedUrl: string;
  driveOriginalId?: string;
  driveCroppedId?: string;
  storageType: string;
  status: "SUBMITTED" | "APPROVED" | "PRINTED" | "REJECTED";
  adminNote?: string;
  printedAt?: string;
  createdAt: string;
}

export default function AdminStudentCardsPage() {
  const [photos, setPhotos] = useState<CardPhotoItem[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    submitted: 0,
    printed: 0,
    rejected: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Selected Photo Modal
  const [selectedPhoto, setSelectedPhoto] = useState<CardPhotoItem | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [adminNoteInput, setAdminNoteInput] = useState("");
  const [studentEmailInput, setStudentEmailInput] = useState("");
  const [sendNotificationInput, setSendNotificationInput] = useState(true);
  const [actionSuccess, setActionSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  // Helper chuẩn hóa URL ảnh xem trước
  const getImageSrc = (itemUrl?: string, driveId?: string | null) => {
    if (driveId) {
      return `/api/files/drive?id=${driveId}`;
    }
    if (!itemUrl) return "";
    if (itemUrl.startsWith("/") || itemUrl.startsWith("data:")) {
      return itemUrl;
    }
    const match = itemUrl.match(/id=([a-zA-Z0-9_-]+)/);
    if (match) {
      return `/api/files/drive?id=${match[1]}`;
    }
    return itemUrl;
  };

  // Helper chuẩn hóa link tải ảnh về máy
  const getDownloadUrl = (itemUrl?: string, driveId?: string | null, filename?: string) => {
    const safeName = encodeURIComponent(filename || "photo.jpg");
    if (driveId) {
      return `/api/files/drive?id=${driveId}&download=1&filename=${safeName}`;
    }
    if (itemUrl) {
      const match = itemUrl.match(/id=([a-zA-Z0-9_-]+)/);
      if (match) {
        return `/api/files/drive?id=${match[1]}&download=1&filename=${safeName}`;
      }
      return itemUrl;
    }
    return "#";
  };

  const fetchCardPhotos = async () => {
    setIsLoading(true);
    try {
      const query = new URLSearchParams();
      if (search) query.append("search", search);
      if (statusFilter !== "ALL") query.append("status", statusFilter);

      const res = await fetch(`/api/student-cards?${query.toString()}`);
      const data = await res.json();
      if (data.success) {
        setPhotos(data.photos || []);
        if (data.stats) setStats(data.stats);
      }
    } catch (err) {
      console.error("Lỗi tải danh sách ảnh thẻ:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCardPhotos();
  }, [statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCardPhotos();
  };

  // Cập nhật trạng thái in thẻ
  const handleUpdateStatus = async (id: string, newStatus: string) => {
    setIsUpdating(true);
    setActionSuccess("");
    setActionError("");

    try {
      const res = await fetch(`/api/student-cards/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          adminNote: adminNoteInput || undefined,
          email: studentEmailInput || undefined,
          sendNotification: sendNotificationInput,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const statusLabel =
          newStatus === "PRINTED"
            ? "Đã in thẻ"
            : newStatus === "REJECTED"
            ? "Yêu cầu chụp lại"
            : newStatus;

        let msg = `Đã cập nhật trạng thái sang "${statusLabel}"!`;
        if (data.emailSent) {
          msg += ` Đã gửi email thông báo thành công tới ${data.targetEmail}.`;
        } else if (sendNotificationInput && !data.targetEmail) {
          msg += ` (Lưu ý: Sinh viên chưa có email nên chưa gửi được thư thông báo).`;
        }
        setActionSuccess(msg);
        fetchCardPhotos();
        if (selectedPhoto && selectedPhoto.id === id) {
          setSelectedPhoto({
            ...selectedPhoto,
            ...data.data,
            email: studentEmailInput || selectedPhoto.email,
          });
        }
      } else {
        setActionError(data.error || "Cập nhật thất bại");
      }
    } catch {
      setActionError("Lỗi kết nối máy chủ");
    } finally {
      setIsUpdating(false);
    }
  };

  // Xóa hồ sơ ảnh thẻ
  const handleDelete = async (id: string) => {
    if (!confirm("Bạn có chắc chắn muốn xóa hồ sơ ảnh thẻ này?")) return;
    try {
      const res = await fetch(`/api/student-cards/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        if (selectedPhoto?.id === id) setSelectedPhoto(null);
        fetchCardPhotos();
      }
    } catch {
      alert("Lỗi khi xóa hồ sơ ảnh thẻ");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SUBMITTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            Chờ in thẻ
          </span>
        );
      case "PRINTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> Đã in thẻ
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5" /> Yêu cầu chụp lại
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 w-full max-w-[1600px] mx-auto">
      {/* Title & Stats */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <IdCard className="w-7 h-7 text-blue-600" />
            Quản Lý Ảnh Thẻ Sinh Viên
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Duyệt ảnh 3x4 chụp trực tuyến của sinh viên, xem ảnh gốc và tải file về phục vụ in thẻ.
          </p>
        </div>

        {/* Stats Pills */}
        <div className="flex items-center gap-2 text-xs font-bold">
          <div className="bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
            Tổng: <span className="text-blue-700">{stats.total}</span>
          </div>
          <div className="bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 text-amber-800 shadow-2xs">
            Chờ in: <span>{stats.submitted}</span>
          </div>
          <div className="bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 text-emerald-800 shadow-2xs">
            Đã in: <span>{stats.printed}</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3 text-xs font-semibold">
          {[
            { id: "ALL", label: "Tất cả hồ sơ" },
            { id: "SUBMITTED", label: "Chờ in thẻ" },
            { id: "PRINTED", label: "Đã in thẻ" },
            { id: "REJECTED", label: "Yêu cầu chụp lại" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl transition-all ${
                statusFilter === tab.id
                  ? "bg-blue-600 text-white font-bold shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo Mã số sinh viên, Họ tên, Lớp học, Số điện thoại..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs"
          >
            <Search className="w-4 h-4" /> Tìm kiếm
          </button>
          <button
            type="button"
            onClick={fetchCardPhotos}
            className="p-2 border border-slate-300 rounded-xl hover:bg-slate-100 text-slate-600"
            title="Làm mới"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Grid List of Student Photos */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <span className="text-xs">Đang tải danh sách ảnh thẻ...</span>
        </div>
      ) : photos.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
          <IdCard className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">Chưa có hồ sơ ảnh thẻ nào</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Sinh viên chụp hoặc tải ảnh thẻ tại trang Cổng Người Học sẽ hiển thị danh sách tại đây.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {photos.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between group"
            >
              {/* Photo 3x4 Thumbnail */}
              <div className="relative aspect-3/4 bg-slate-100 overflow-hidden cursor-pointer" onClick={() => {
                setSelectedPhoto(item);
                setAdminNoteInput(item.adminNote || "");
                setStudentEmailInput(item.email || "");
                setSendNotificationInput(true);
                setActionSuccess("");
                setActionError("");
              }}>
                <img
                  src={getImageSrc(item.croppedUrl, item.driveCroppedId)}
                  alt={item.studentName}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  onError={(e) => {
                    if (item.driveCroppedId && !e.currentTarget.src.includes("/api/files/drive")) {
                      e.currentTarget.src = `/api/files/drive?id=${item.driveCroppedId}`;
                    }
                  }}
                />
                <div className="absolute top-2 left-2">
                  {getStatusBadge(item.status)}
                </div>
              </div>

              {/* Info Body */}
              <div className="p-3.5 space-y-1.5 flex-1">
                <div className="font-bold text-slate-900 text-sm line-clamp-1">
                  {item.studentName}
                </div>
                <div className="text-xs font-mono font-bold text-blue-700">
                  {item.studentCode}
                </div>
                <div className="text-xs text-slate-500 line-clamp-1">
                  Lớp: {item.className || "Chưa xếp"}
                </div>
                <div className="text-[11px] text-slate-400">
                  {new Date(item.createdAt).toLocaleDateString("vi-VN")}
                </div>
              </div>

              {/* Actions */}
              <div className="p-3 pt-0 border-t border-slate-100 flex items-center justify-between gap-1 mt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPhoto(item);
                    setAdminNoteInput(item.adminNote || "");
                    setStudentEmailInput(item.email || "");
                    setSendNotificationInput(true);
                    setActionSuccess("");
                    setActionError("");
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> Chi tiết
                </button>

                <a
                  href={getDownloadUrl(item.croppedUrl, item.driveCroppedId, `${item.studentCode}_${item.studentName.replace(/\s+/g, "_")}_3x4.jpg`)}
                  download={`${item.studentCode}_${item.studentName.replace(/\s+/g, "_")}_3x4.jpg`}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1 shadow-2xs"
                  title="Tải ảnh 3x4"
                >
                  <Download className="w-3.5 h-3.5" /> 3x4
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================= MODAL CHI TIẾT ẢNH THẺ ================= */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-6 flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="h-16 px-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <IdCard className="w-5 h-5 text-blue-400" />
                <span className="font-bold text-sm">
                  Chi Tiết Ảnh Thẻ: {selectedPhoto.studentName} ({selectedPhoto.studentCode})
                </span>
              </div>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* 2 Photos View */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-start">
                {/* 3x4 Cropped Photo */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-blue-200 text-center space-y-3">
                  <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
                    Ảnh 3x4 Chuẩn In Thẻ
                  </span>
                  <div className="w-44 aspect-3/4 mx-auto rounded-xl overflow-hidden shadow-md border-2 border-white bg-slate-200">
                    <img
                      src={getImageSrc(selectedPhoto.croppedUrl, selectedPhoto.driveCroppedId)}
                      alt="Ảnh 3x4"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        if (selectedPhoto.driveCroppedId && !e.currentTarget.src.includes("/api/files/drive")) {
                          e.currentTarget.src = `/api/files/drive?id=${selectedPhoto.driveCroppedId}`;
                        }
                      }}
                    />
                  </div>
                  <a
                    href={getDownloadUrl(selectedPhoto.croppedUrl, selectedPhoto.driveCroppedId, `${selectedPhoto.studentCode}_${selectedPhoto.studentName.replace(/\s+/g, "_")}_3x4.jpg`)}
                    download={`${selectedPhoto.studentCode}_${selectedPhoto.studentName.replace(/\s+/g, "_")}_3x4.jpg`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs"
                  >
                    <Download className="w-4 h-4" /> Tải ảnh 3x4 về máy
                  </a>
                </div>

                {/* Full Original Photo */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-center space-y-3">
                  <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-slate-200 text-slate-700 text-xs font-bold">
                    Ảnh Chụp Gốc Đầy Đủ
                  </span>
                  <div className="w-full aspect-4/3 rounded-xl overflow-hidden shadow-sm border border-slate-300 bg-slate-900 flex items-center justify-center">
                    <img
                      src={getImageSrc(selectedPhoto.originalUrl, selectedPhoto.driveOriginalId)}
                      alt="Ảnh gốc"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        if (selectedPhoto.driveOriginalId && !e.currentTarget.src.includes("/api/files/drive")) {
                          e.currentTarget.src = `/api/files/drive?id=${selectedPhoto.driveOriginalId}`;
                        }
                      }}
                    />
                  </div>
                  <a
                    href={getDownloadUrl(selectedPhoto.originalUrl, selectedPhoto.driveOriginalId, `${selectedPhoto.studentCode}_${selectedPhoto.studentName.replace(/\s+/g, "_")}_FULL.jpg`)}
                    download={`${selectedPhoto.studentCode}_${selectedPhoto.studentName.replace(/\s+/g, "_")}_FULL.jpg`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold"
                  >
                    <Download className="w-4 h-4" /> Tải ảnh gốc
                  </a>
                </div>
              </div>

              {/* Student Metadata */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Họ và tên:</span>
                  <strong className="text-slate-900">{selectedPhoto.studentName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Mã số sinh viên:</span>
                  <strong className="text-blue-700 font-mono">{selectedPhoto.studentCode}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Lớp:</span>
                  <span className="font-semibold text-slate-800">{selectedPhoto.className || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Khoa:</span>
                  <span className="text-slate-700">{selectedPhoto.facultyName || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Số điện thoại:</span>
                  <span className="text-slate-700 font-mono">{selectedPhoto.phone || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Email:</span>
                  <span className="text-slate-700">{selectedPhoto.email || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Lưu trữ:</span>
                  <span className="font-semibold text-blue-700">{selectedPhoto.storageType}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Thời gian nộp:</span>
                  <span className="text-slate-700">
                    {new Date(selectedPhoto.createdAt).toLocaleString("vi-VN")}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Trạng thái:</span>
                  {getStatusBadge(selectedPhoto.status)}
                </div>
              </div>

              {/* Cấu hình Email Thông Báo Sinh Viên */}
              <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200/80 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-blue-600" />
                    Email nhận thông báo của sinh viên:
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-blue-900 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={sendNotificationInput}
                      onChange={(e) => setSendNotificationInput(e.target.checked)}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-0"
                    />
                    <span>Gửi email thông báo tự động</span>
                  </label>
                </div>
                <input
                  type="email"
                  value={studentEmailInput}
                  onChange={(e) => setStudentEmailInput(e.target.value)}
                  placeholder="Nhập email sinh viên để gửi thông báo kết quả in thẻ/chụp lại..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <p className="text-[11px] text-slate-500">
                  Hệ thống sẽ gửi email có đầy đủ logo, thông tin người quản lý, địa chỉ nhận thẻ và hướng dẫn chi tiết theo đúng cấu hình SMTP Gmail.
                </p>
              </div>

              {/* Admin Note & Status Controls */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-800">
                  Ghi chú quản trị (hoặc lý do yêu cầu chụp lại):
                </label>
                <input
                  type="text"
                  value={adminNoteInput}
                  onChange={(e) => setAdminNoteInput(e.target.value)}
                  placeholder="VD: Đã gửi file cho xưởng in thẻ, hoặc: Ảnh hơi tối, vui lòng chụp lại..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />

                {actionSuccess && (
                  <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl flex items-center gap-2 border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{actionSuccess}</span>
                  </div>
                )}

                {actionError && (
                  <div className="p-3 bg-rose-50 text-rose-800 text-xs rounded-xl flex items-center gap-2 border border-rose-200">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{actionError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleDelete(selectedPhoto.id)}
                    className="px-3.5 py-2 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" /> Xóa ảnh này
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleUpdateStatus(selectedPhoto.id, "REJECTED")}
                      className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-bold transition-colors"
                    >
                      Yêu cầu chụp lại
                    </button>

                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleUpdateStatus(selectedPhoto.id, "PRINTED")}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
                    >
                      <Printer className="w-4 h-4" /> Đã in thẻ
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
