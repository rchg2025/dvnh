"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Filter,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  UploadCloud,
  FileCheck2,
  Eye,
  Trash2,
  AlertCircle,
  Loader2,
  X,
  Send,
  Calendar,
  Building2,
  User,
  Phone,
  Mail,
  Download,
} from "lucide-react";

interface RequestItem {
  id: string;
  requestCode: string;
  studentId: string;
  quantity: number;
  purpose: string;
  contactPhone: string;
  contactEmail?: string;
  note?: string;
  status: "PENDING" | "PROCESSING" | "APPROVED" | "REJECTED" | "COMPLETED";
  adminFeedback?: string;
  reviewerName?: string;
  reviewedAt?: string;
  issuedCertificateUrl?: string;
  issuedCertificateName?: string;
  issuedCertificateDriveId?: string;
  issuedAt?: string;
  createdAt: string;
  attachedFilesParsed?: Array<{
    name: string;
    url: string;
    size: number;
    storageType?: string;
  }>;
  certificateType: {
    id: string;
    name: string;
    code: string;
    processingDays: number;
    fee: number;
  };
  student: {
    id: string;
    studentCode: string;
    fullName: string;
    gender: string;
    dateOfBirth: string;
    status: string;
    class: {
      name: string;
      code: string;
      campus?: string;
      faculty: {
        name: string;
      };
    };
  };
}

function HoSoManagementContent() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") || "ALL";
  const initialId = searchParams.get("id") || "";

  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [certTypes, setCertTypes] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [certTypeFilter, setCertTypeFilter] = useState("ALL");
  const [classFilter, setClassFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modal Chi tiết & Xử lý
  const [selectedRequest, setSelectedRequest] = useState<RequestItem | null>(null);
  const [newStatus, setNewStatus] = useState<string>("");
  const [adminFeedback, setAdminFeedback] = useState("");
  const [reviewerName, setReviewerName] = useState("Ban Đào tạo");
  const [isUpdating, setIsUpdating] = useState(false);
  const [actionSuccess, setActionSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  // Upload giấy chứng nhận kết quả cho SV
  const [isUploadingCert, setIsUploadingCert] = useState(false);
  const [issuedCertFile, setIssuedCertFile] = useState<{
    url: string;
    name: string;
    driveFileId?: string;
  } | null>(null);

  // Load danh mục loại giấy & lớp học để lọc
  useEffect(() => {
    async function loadMeta() {
      try {
        const [resTypes, resClasses] = await Promise.all([
          fetch("/api/admin/certificate-types"),
          fetch("/api/admin/classes"),
        ]);
        const dataTypes = await resTypes.json();
        const dataClasses = await resClasses.json();
        if (dataTypes.success) setCertTypes(dataTypes.certificateTypes || []);
        if (dataClasses.success) setClasses(dataClasses.classes || []);
      } catch (err) {
        console.error("Lỗi tải metadata:", err);
      }
    }
    loadMeta();
  }, []);

  // Fetch danh sách hồ sơ
  const fetchRequests = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.append("status", statusFilter);
      if (certTypeFilter !== "ALL") params.append("certTypeId", certTypeFilter);
      if (classFilter !== "ALL") params.append("classId", classFilter);
      if (searchQuery.trim()) params.append("search", searchQuery.trim());
      params.append("page", String(page));
      params.append("limit", "20");

      const res = await fetch(`/api/admin/requests?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setRequests(data.data || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotalCount(data.pagination?.total || 0);

        // Nếu có param id từ dashboard, mở modal ngay
        if (initialId && !selectedRequest) {
          const matched = (data.data || []).find((r: RequestItem) => r.id === initialId);
          if (matched) {
            openRequestModal(matched);
          }
        }
      }
    } catch (err) {
      console.error("Lỗi tải danh sách hồ sơ:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [statusFilter, certTypeFilter, classFilter, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchRequests();
  };

  const openRequestModal = (req: RequestItem) => {
    setSelectedRequest(req);
    setNewStatus(req.status);
    setAdminFeedback(req.adminFeedback || "");
    setReviewerName(req.reviewerName || "Ban Đào tạo");
    setIssuedCertFile(
      req.issuedCertificateUrl
        ? {
            url: req.issuedCertificateUrl,
            name: req.issuedCertificateName || "Giay_xac_nhan.pdf",
            driveFileId: req.issuedCertificateDriveId,
          }
        : null
    );
    setActionSuccess("");
    setActionError("");
  };

  // Upload file giấy hoàn tất cho sinh viên
  const handleUploadIssuedCert = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCert(true);
    setActionError("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("subfolder", "issued_certs");

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (data.success && data.file) {
        setIssuedCertFile({
          url: data.file.url,
          name: data.file.name,
          driveFileId: data.file.driveFileId,
        });
        // Tự động chuyển status sang APPROVED nếu chưa duyệt
        setNewStatus("APPROVED");
      } else {
        setActionError(data.error || "Tải lên file chứng nhận thất bại");
      }
    } catch {
      setActionError("Lỗi kết nối khi tải lên file chứng nhận");
    } finally {
      setIsUploadingCert(false);
      e.target.value = "";
    }
  };

  // Cập nhật trạng thái và phản hồi hồ sơ
  const handleUpdateRequest = async () => {
    if (!selectedRequest) return;

    setIsUpdating(true);
    setActionSuccess("");
    setActionError("");

    try {
      const payload: any = {
        status: newStatus,
        adminFeedback,
        reviewerName,
      };

      if (issuedCertFile) {
        payload.issuedCertificateUrl = issuedCertFile.url;
        payload.issuedCertificateName = issuedCertFile.name;
        payload.issuedCertificateDriveId = issuedCertFile.driveFileId;
      }

      const res = await fetch(`/api/admin/requests/${selectedRequest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setActionError(data.error || "Cập nhật hồ sơ thất bại");
      } else {
        setActionSuccess("Cập nhật hồ sơ thành công!");
        // Refresh danh sách
        fetchRequests();
        // Cập nhật selected request
        setSelectedRequest(data.request);
      }
    } catch {
      setActionError("Lỗi hệ thống khi cập nhật hồ sơ");
    } finally {
      setIsUpdating(false);
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3" /> Chờ tiếp nhận
          </span>
        );
      case "PROCESSING":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Loader2 className="w-3 h-3 animate-spin" /> Đang xử lý
          </span>
        );
      case "APPROVED":
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Đã duyệt cấp
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3" /> Từ chối
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 w-full max-w-[1600px] mx-auto">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Hồ Sơ Đăng Ký Cấp Giấy
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Rà soát hồ sơ sinh viên, phê duyệt và tải lên giấy xác nhận điện tử lên Google Team Drive.
          </p>
        </div>

        <div className="text-xs font-bold text-slate-500 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs">
          Tổng cộng: <strong className="text-blue-700">{totalCount}</strong> hồ sơ
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3 text-xs font-semibold">
          {[
            { id: "ALL", label: "Tất cả" },
            { id: "PENDING", label: "Chờ tiếp nhận" },
            { id: "PROCESSING", label: "Đang xử lý" },
            { id: "APPROVED", label: "Đã duyệt & Cấp giấy" },
            { id: "REJECTED", label: "Bị từ chối" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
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

        {/* Search & Dropdown Filters */}
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Tìm theo Mã hồ sơ, Mã HSSV, Họ tên, SĐT..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <select
              value={certTypeFilter}
              onChange={(e) => {
                setCertTypeFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="ALL">Tất cả loại giấy</option>
              {certTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <select
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setPage(1);
              }}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="ALL">Tất cả lớp</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors"
            >
              Lọc
            </button>
          </div>
        </form>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="text-sm">Đang tải dữ liệu hồ sơ...</span>
          </div>
        ) : requests.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-sm">
            Không tìm thấy hồ sơ nào phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <div>
            {/* Mobile Card View (< sm) */}
            <div className="sm:hidden divide-y divide-slate-200">
              {requests.map((req) => (
                <div key={req.id} className="p-4 space-y-3 bg-white hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-blue-700 text-xs">
                      {req.requestCode}
                    </span>
                    {renderStatusBadge(req.status)}
                  </div>

                  <div>
                    <div className="font-bold text-slate-900 text-sm">{req.student.fullName}</div>
                    <div className="text-slate-500 text-xs flex items-center gap-2 mt-0.5">
                      <span>MSSV: <strong className="text-slate-700">{req.student.studentCode}</strong></span>
                      <span>•</span>
                      <span>{req.student.class.name}</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs space-y-1">
                    <div className="font-semibold text-slate-800 line-clamp-1">
                      {req.certificateType.name}
                    </div>
                    <div className="text-slate-500 flex justify-between">
                      <span>Số lượng: {req.quantity} bản</span>
                      <span>
                        {new Date(req.createdAt).toLocaleDateString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => openRequestModal(req)}
                    className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Rà soát & Xử lý hồ sơ
                  </button>
                </div>
              ))}
            </div>

            {/* Desktop Table View (>= sm) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Mã hồ sơ</th>
                    <th className="py-3 px-4">Sinh viên</th>
                    <th className="py-3 px-4">Lớp / Khoa</th>
                    <th className="py-3 px-4">Loại giấy</th>
                    <th className="py-3 px-4">Mục đích</th>
                    <th className="py-3 px-4">Ngày gửi</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((req) => (
                    <tr key={req.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                        {req.requestCode}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{req.student.fullName}</div>
                        <div className="text-slate-400 text-xs">MSSV: {req.student.studentCode}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-semibold text-slate-800">{req.student.class.name}</div>
                        <div className="text-slate-500 text-xs truncate max-w-[150px]">
                          {req.student.class.faculty.name}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 line-clamp-1 max-w-[180px]">
                          {req.certificateType.name}
                        </div>
                        <span className="text-slate-400 text-xs">SL: {req.quantity} bản</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-600 line-clamp-1 max-w-[180px]">
                          {req.purpose}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-500 text-xs">
                        {new Date(req.createdAt).toLocaleDateString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {renderStatusBadge(req.status)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => openRequestModal(req)}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-semibold text-xs transition-colors"
                        >
                          Rà soát & Duyệt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Trang {page} / {totalPages}
            </span>
            <div className="flex gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-100"
              >
                Trước
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-100"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL: CHI TIẾT & PHÊ DUYỆT HỒ SƠ ================= */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-4 sm:my-8 max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-4 sm:p-6 bg-slate-900 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-[11px] sm:text-xs text-blue-300 font-mono">
                    HỒ SƠ: {selectedRequest.requestCode}
                  </div>
                  <h3 className="font-bold text-base sm:text-lg text-white">
                    Rà Soát & Xử Lý Cấp Giấy
                  </h3>
                </div>
              </div>

              <button
                onClick={() => setSelectedRequest(null)}
                className="p-1.5 sm:p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6 text-xs sm:text-sm">
              {/* Thông tin sinh viên */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px] block">
                  Thông tin Sinh viên đăng ký
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-slate-400 text-xs block">Họ và tên:</span>
                    <strong className="text-slate-900 text-sm">
                      {selectedRequest.student.fullName}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-xs block">Mã HSSV:</span>
                    <strong className="text-blue-700 text-sm font-mono">
                      {selectedRequest.student.studentCode}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-xs block">Lớp:</span>
                    <strong className="text-slate-900">{selectedRequest.student.class.name}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-xs block">Khoa:</span>
                    <span className="text-slate-700 font-medium">
                      {selectedRequest.student.class.faculty.name}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-xs block">Ngày sinh / Giới tính:</span>
                    <span className="text-slate-700 font-medium">
                      {selectedRequest.student.dateOfBirth} ({selectedRequest.student.gender})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-xs block">Cơ sở:</span>
                    <span className="text-slate-700 font-medium">
                      {selectedRequest.student.class.campus || "TP.HCM"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Thông tin giấy tờ yêu cầu */}
              <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-2">
                <span className="font-bold text-blue-900 uppercase tracking-wider text-[11px] block">
                  Chi tiết yêu cầu cấp giấy
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400 text-xs block">Loại giấy:</span>
                    <strong className="text-slate-900 text-sm">
                      {selectedRequest.certificateType.name}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-xs block">Số lượng & Lệ phí:</span>
                    <span className="text-slate-800 font-semibold">
                      {selectedRequest.quantity} bản •{" "}
                      {selectedRequest.certificateType.fee === 0
                        ? "Miễn phí"
                        : `${(
                            selectedRequest.certificateType.fee * selectedRequest.quantity
                          ).toLocaleString("vi-VN")} đ`}
                    </span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 text-xs block">Mục đích:</span>
                    <p className="text-slate-800 font-medium">{selectedRequest.purpose}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 text-xs block">SĐT liên hệ:</span>
                    <span className="text-slate-800 font-medium">
                      {selectedRequest.contactPhone}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-xs block">Email:</span>
                    <span className="text-slate-800 font-medium">
                      {selectedRequest.contactEmail || "Không cung cấp"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Giấy tờ sinh viên đã upload lên Google Team Drive */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px] block">
                  Giấy tờ minh chứng sinh viên nộp lên Google Team Drive (
                  {selectedRequest.attachedFilesParsed?.length || 0} file):
                </span>
                {!selectedRequest.attachedFilesParsed ||
                selectedRequest.attachedFilesParsed.length === 0 ? (
                  <p className="text-slate-400 text-xs italic">
                    Sinh viên không tải lên file minh chứng nào.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedRequest.attachedFilesParsed.map((f, i) => (
                      <div
                        key={i}
                        className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between"
                      >
                        <div className="truncate pr-2">
                          <span className="font-medium text-slate-800 block truncate">
                            {f.name}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {(f.size / 1024).toFixed(0)} KB •{" "}
                            {f.storageType === "GOOGLE_DRIVE" ? "Google Drive" : "Lưu trữ máy chủ"}
                          </span>
                        </div>
                        {f.url && f.url !== "#" && (
                          <a
                            href={f.url}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1 shrink-0"
                          >
                            Xem file <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* KHU VỰC UPLOAD GIẤY XÁC NHẬN / CHỨNG NHẬN KẾT QUẢ CHO SINH VIÊN TẢI VỀ */}
              <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4 text-emerald-600" />
                    Upload Giấy Xác Nhận / Chứng Nhận Bản Điện Tử (cho Sinh viên tải về)
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  Sau khi in/ký duyệt hoặc tạo file PDF có con dấu, tải file lên tại đây để lưu vào Google Team Drive. Sinh viên tra cứu bằng mã hồ sơ sẽ nhận được nút tải văn bản này về máy.
                </p>

                {issuedCertFile ? (
                  <div className="p-3 bg-white rounded-xl border border-emerald-300 flex items-center justify-between">
                    <div className="flex items-center gap-2 truncate pr-2">
                      <FileCheck2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-900 block truncate">
                          {issuedCertFile.name}
                        </span>
                        <span className="text-[11px] text-emerald-700">
                          Đã sẵn sàng cấp cho Sinh viên
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={issuedCertFile.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" /> Xem trước
                      </a>
                      <button
                        onClick={() => setIssuedCertFile(null)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <input
                      type="file"
                      id="issued-cert-upload"
                      onChange={handleUploadIssuedCert}
                      accept=".pdf,.doc,.docx,image/*"
                      className="hidden"
                    />
                    <label
                      htmlFor="issued-cert-upload"
                      className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition-colors"
                    >
                      {isUploadingCert ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Đang tải file lên Google Drive...
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-4 h-4" />
                          Chọn file Giấy xác nhận (PDF/Ảnh) tải lên
                        </>
                      )}
                    </label>
                  </div>
                )}
              </div>

              {/* Trạng thái & Phản hồi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Trạng thái hồ sơ
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-semibold text-xs sm:text-sm bg-white"
                  >
                    <option value="PENDING">Chờ tiếp nhận (PENDING)</option>
                    <option value="PROCESSING">Đang rà soát & Xử lý (PROCESSING)</option>
                    <option value="APPROVED">Đã duyệt & Cấp giấy (APPROVED)</option>
                    <option value="REJECTED">Từ chối hồ sơ (REJECTED)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Cán bộ / Bộ phận duyệt
                  </label>
                  <input
                    type="text"
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Ghi chú phản hồi cho Sinh viên (Sinh viên sẽ thấy nội dung này khi tra cứu)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="VD: Hồ sơ hợp lệ. Giấy xác nhận đã được duyệt điện tử hoặc mời bạn đến nhận bản cứng tại phòng A101..."
                    value={adminFeedback}
                    onChange={(e) => setAdminFeedback(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  />
                </div>
              </div>

              {actionSuccess && (
                <div className="p-3 bg-emerald-50 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  {actionSuccess}
                </div>
              )}

              {actionError && (
                <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  {actionError}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center shrink-0">
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100"
              >
                Đóng
              </button>

              <button
                type="button"
                disabled={isUpdating}
                onClick={handleUpdateRequest}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm flex items-center gap-2 disabled:opacity-50"
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Lưu cập nhật & Thông báo SV
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HoSoManagementPage() {
  return (
    <Suspense fallback={
      <div className="py-20 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    }>
      <HoSoManagementContent />
    </Suspense>
  );
}
