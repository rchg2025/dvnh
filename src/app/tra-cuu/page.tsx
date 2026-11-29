"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import Link from "next/link";
import {
  Search,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Download,
  Calendar,
  Building2,
  User,
  ArrowRight,
  Loader2,
  FileCheck2,
  ExternalLink,
  ChevronRight,
  Info,
} from "lucide-react";

interface RequestDetail {
  id: string;
  requestCode: string;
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
  issuedAt?: string;
  createdAt: string;
  certificateType: {
    name: string;
    code: string;
    processingDays: number;
    fee: number;
  };
  student?: {
    fullName: string;
    studentCode: string;
    className: string;
    facultyName: string;
    dateOfBirth?: string;
  };
  attachedFilesParsed?: Array<{
    name: string;
    url: string;
    size: number;
    storageType?: string;
  }>;
}

function TraCuuContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") || "";

  const [query, setQuery] = useState(initialCode);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [resultType, setResultType] = useState<"SINGLE" | "LIST" | null>(null);
  const [singleRequest, setSingleRequest] = useState<RequestDetail | null>(null);
  const [requestList, setRequestList] = useState<RequestDetail[]>([]);
  const [studentInfo, setStudentInfo] = useState<any>(null);

  const performSearch = async (searchTerm: string) => {
    const q = searchTerm.trim();
    if (!q) {
      setError("Vui lòng nhập Mã hồ sơ hoặc Mã HSSV");
      return;
    }

    setIsLoading(true);
    setError("");
    setSingleRequest(null);
    setRequestList([]);
    setResultType(null);

    try {
      const res = await fetch(`/api/requests/track?query=${encodeURIComponent(q)}`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Không tìm thấy hồ sơ đăng ký tương ứng!");
      } else {
        if (data.foundType === "SINGLE") {
          setResultType("SINGLE");
          setSingleRequest(data.data);
        } else {
          setResultType("LIST");
          setRequestList(data.requests);
          setStudentInfo(data.student);
        }
      }
    } catch {
      setError("Lỗi kết nối tới máy chủ khi tra cứu. Vui lòng thử lại!");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      performSearch(initialCode);
    }
  }, [initialCode]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(query);
  };

  // Helper hiển thị badge trạng thái
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5" /> Chờ tiếp nhận
          </span>
        );
      case "PROCESSING":
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang xử lý
          </span>
        );
      case "APPROVED":
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" /> Đã duyệt & Cấp giấy
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5" /> Bị từ chối
          </span>
        );
      default:
        return null;
    }
  };

  // Tiến trình đồ họa 3 bước
  const renderStepProgress = (status: string) => {
    if (status === "REJECTED") {
      return (
        <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-3">
          <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-sm">Hồ sơ chưa được phê duyệt</div>
            <p className="mt-1">
              Hồ sơ của bạn không hợp lệ hoặc thiếu giấy tờ theo quy định. Vui lòng xem phản hồi chi tiết của Cán bộ xử lý bên dưới để bổ sung hoặc đăng ký lại.
            </p>
          </div>
        </div>
      );
    }

    const isStep1Done = true;
    const isStep2Done = status === "PROCESSING" || status === "APPROVED" || status === "COMPLETED";
    const isStep3Done = status === "APPROVED" || status === "COMPLETED";

    return (
      <div className="bg-slate-50 p-4 sm:p-6 rounded-2xl border border-slate-200">
        <div className="flex items-center justify-between relative">
          {/* Thanh ngang nằm chính giữa tâm của các vòng tròn icon */}
          <div className="absolute top-5 left-8 right-8 -translate-y-1/2 h-1 bg-slate-200 z-0">
            <div
              className={`h-full transition-all duration-500 ${
                isStep3Done ? "w-full bg-emerald-500" : isStep2Done ? "w-1/2 bg-blue-500" : "w-0"
              }`}
            />
          </div>

          {/* Nấc 1: Đã tiếp nhận */}
          <div className="flex flex-col items-center text-center relative z-10">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-slate-50 transition-colors ${
                isStep1Done ? "bg-emerald-600 text-white shadow-xs" : "bg-slate-200 text-slate-600"
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 mt-2">1. Đã tiếp nhận</span>
          </div>

          {/* Nấc 2: Đang xử lý */}
          <div className="flex flex-col items-center text-center relative z-10">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-slate-50 transition-colors ${
                isStep2Done ? "bg-blue-600 text-white shadow-xs" : "bg-slate-200 text-slate-500"
              }`}
            >
              {isStep2Done ? <Clock className="w-5 h-5" /> : "2"}
            </div>
            <span className="text-xs font-bold text-slate-800 mt-2">2. Đang rà soát</span>
          </div>

          {/* Nấc 3: Đã duyệt & Cấp giấy */}
          <div className="flex flex-col items-center text-center relative z-10">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-slate-50 transition-colors ${
                isStep3Done ? "bg-emerald-600 text-white shadow-xs" : "bg-slate-200 text-slate-500"
              }`}
            >
              {isStep3Done ? <FileCheck2 className="w-5 h-5" /> : "3"}
            </div>
            <span className="text-xs font-bold text-slate-800 mt-2">3. Sẵn sàng nhận</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-10 max-w-[1600px] mx-auto w-full">
        {/* Page Header */}
        <div className="mb-6 sm:mb-8 text-center sm:text-left">
          <span className="text-xs font-bold text-blue-700 uppercase tracking-wider block mb-1">
            Cổng Thông Tin Trực Tuyến
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Tra Cứu Tiến Độ & Tải Giấy Xác Nhận
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-3xl">
            Nhập Mã hồ sơ (ví dụ: <code className="bg-slate-200 px-1.5 py-0.5 rounded text-blue-700 font-mono font-bold">HS-202611-0001</code>) hoặc Mã HSSV để theo dõi tiến trình xử lý và tải văn bản điện tử hoàn tất.
          </p>
        </div>

        {/* Search Bar Form */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs mb-8">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
              <input
                type="text"
                placeholder="Nhập Mã hồ sơ (HS-...) hoặc Mã HSSV (VD: 202500004)..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium text-base shadow-xs"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Đang tra cứu...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Tra cứu ngay
                </>
              )}
            </button>
          </form>

          {/* Quick Examples */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Mã mẫu thử nghiệm:</span>
            <button
              onClick={() => {
                setQuery("HS-202611-0001");
                performSearch("HS-202611-0001");
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-100 text-blue-700 font-mono cursor-pointer transition-colors font-semibold"
            >
              HS-202611-0001 (Đã duyệt)
            </button>
            <button
              onClick={() => {
                setQuery("HS-202611-0002");
                performSearch("HS-202611-0002");
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-100 text-blue-700 font-mono cursor-pointer transition-colors font-semibold"
            >
              HS-202611-0002 (Chờ duyệt)
            </button>
            <button
              onClick={() => {
                setQuery("202500004");
                performSearch("202500004");
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-100 text-blue-700 font-mono cursor-pointer transition-colors font-semibold"
            >
              202500004 (Tra theo Mã SV)
            </button>
          </div>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-3 mb-8">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
            <div>
              <div className="font-bold">Không tìm thấy dữ liệu!</div>
              <div>{error}</div>
            </div>
          </div>
        )}

        {/* ================= RESULT: SINGLE REQUEST DETAIL ================= */}
        {resultType === "SINGLE" && singleRequest && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-6 p-6 sm:p-10">
            {/* Header hồ sơ */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-5">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Hồ sơ đăng ký cấp giấy
                </span>
                <div className="text-2xl sm:text-3xl font-black font-mono text-blue-700 mt-0.5">
                  {singleRequest.requestCode}
                </div>
              </div>
              <div>{renderStatusBadge(singleRequest.status)}</div>
            </div>

            {/* Tiến trình 3 bước */}
            {renderStepProgress(singleRequest.status)}

            {/* KHUNG TẢI GIẤY XÁC NHẬN / CHỨNG NHẬN (KHI ĐÃ DUYỆT) */}
            {(singleRequest.status === "APPROVED" || singleRequest.status === "COMPLETED") && (
              <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-xl sm:text-2xl">Giấy Xác Nhận / Chứng Nhận Của Bạn Đã Sẵn Sàng!</h3>
                    <p className="text-sm sm:text-base text-emerald-50 mt-1 max-w-2xl leading-relaxed">
                      Nhà trường đã ký duyệt và cấp văn bản điện tử chính thức. Bạn có thể bấm nút bên dưới để tải về hoặc in trực tiếp.
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-3">
                  {singleRequest.issuedCertificateUrl ? (
                    <a
                      href={singleRequest.issuedCertificateUrl}
                      target="_blank"
                      rel="noreferrer"
                      download
                      className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-white text-emerald-800 font-extrabold text-sm sm:text-base shadow-lg hover:bg-emerald-50 transition-all hover:scale-105"
                    >
                      <Download className="w-5 h-5" />
                      Tải Giấy Chứng Nhận / Xác Nhận Về Máy (PDF)
                    </a>
                  ) : (
                    <div className="text-xs bg-white/20 px-4 py-2.5 rounded-xl text-white font-medium">
                      Giấy tờ bản cứng đã in xong. Vui lòng mang thẻ HSSV đến Phòng Đào tạo để nhận trực tiếp.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Phản hồi từ Quản trị viên / Cán bộ xử lý */}
            {singleRequest.adminFeedback && (
              <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/70 border border-blue-200 text-slate-800 space-y-1.5">
                <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5 uppercase tracking-wider">
                  <Info className="w-4 h-4 text-blue-700 shrink-0" />
                  Thông báo & Hướng dẫn từ Cán bộ xử lý:
                </div>
                <p className="text-sm sm:text-base text-slate-800 pl-5 leading-relaxed font-medium">
                  {singleRequest.adminFeedback}
                </p>
                {singleRequest.reviewerName && (
                  <div className="text-xs text-slate-500 pl-5 pt-1">
                    Người duyệt: <strong className="text-slate-700">{singleRequest.reviewerName}</strong> • Ngày duyệt:{" "}
                    {singleRequest.reviewedAt
                      ? new Date(singleRequest.reviewedAt).toLocaleDateString("vi-VN")
                      : "Mới đây"}
                  </div>
                )}
              </div>
            )}

            {/* Thông tin hồ sơ chi tiết 2 cột rộng */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              {/* Cột 1: Thông tin sinh viên */}
              <div className="p-5 sm:p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block border-b border-slate-200 pb-2">
                  Thông tin Sinh viên
                </span>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Họ và tên:</span>
                    <strong className="text-slate-900 text-base">{singleRequest.student?.fullName || "Chưa xác định"}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Mã HSSV:</span>
                    <strong className="text-blue-700 font-mono text-base">{singleRequest.student?.studentCode}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Lớp học:</span>
                    <span className="font-semibold text-slate-800">{singleRequest.student?.className}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Khoa trực thuộc:</span>
                    <span className="font-semibold text-slate-800">{singleRequest.student?.facultyName}</span>
                  </div>
                  {singleRequest.student?.dateOfBirth && (
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Ngày sinh:</span>
                      <span className="text-slate-800 font-medium">{singleRequest.student?.dateOfBirth}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Cột 2: Chi tiết giấy tờ */}
              <div className="p-5 sm:p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block border-b border-slate-200 pb-2">
                  Chi tiết yêu cầu cấp giấy
                </span>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Loại văn bản:</span>
                    <strong className="text-slate-900 text-right">{singleRequest.certificateType.name}</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Số lượng:</span>
                    <span className="font-semibold text-slate-800">{singleRequest.quantity} bản</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Lệ phí:</span>
                    <span className="font-semibold text-slate-800">
                      {singleRequest.certificateType.fee === 0
                        ? "Miễn phí"
                        : `${(singleRequest.certificateType.fee * singleRequest.quantity).toLocaleString("vi-VN")} đ`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">SĐT liên hệ:</span>
                    <span className="text-slate-800 font-medium">{singleRequest.contactPhone}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Mục đích:</span>
                    <span className="text-slate-800 font-medium text-right max-w-xs">{singleRequest.purpose}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Danh sách file đính kèm (Full Width) */}
            {singleRequest.attachedFilesParsed && singleRequest.attachedFilesParsed.length > 0 && (
              <div className="p-5 sm:p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block border-b border-slate-200 pb-2">
                  Tài liệu minh chứng sinh viên đã nộp lên Google Team Drive ({singleRequest.attachedFilesParsed.length} file):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {singleRequest.attachedFilesParsed.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 bg-white rounded-xl text-xs sm:text-sm border border-slate-200 shadow-2xs hover:border-blue-400 transition-colors"
                    >
                      <span className="truncate pr-3 font-medium text-slate-800">{f.name}</span>
                      {f.url && f.url !== "#" && (
                        <a
                          href={f.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:text-blue-800 flex items-center gap-1 shrink-0 font-bold bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors"
                        >
                          Xem file <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= RESULT: LIST OF REQUESTS (BY STUDENT CODE) ================= */}
        {resultType === "LIST" && studentInfo && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
                Hồ sơ của sinh viên
              </span>
              <div className="text-xl font-bold text-slate-900 mt-1">{studentInfo.fullName}</div>
              <div className="text-xs text-slate-500 flex flex-wrap gap-4 mt-2">
                <span>MSSV: <strong className="text-blue-700">{studentInfo.studentCode}</strong></span>
                <span>Lớp: <strong>{studentInfo.className}</strong></span>
                <span>Khoa: <strong>{studentInfo.facultyName}</strong></span>
              </div>
            </div>

            {requestList.length === 0 ? (
              <div className="bg-white p-10 rounded-2xl border border-slate-200 text-center text-slate-500">
                Sinh viên chưa đăng ký hồ sơ nào.
                <div className="mt-4">
                  <Link
                    href="/dang-ky"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700"
                  >
                    Đăng ký cấp giấy ngay <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block px-1">
                  Danh sách hồ sơ đã gửi ({requestList.length}):
                </span>

                {requestList.map((req) => (
                  <div
                    key={req.id}
                    onClick={() => {
                      setResultType("SINGLE");
                      setSingleRequest(req);
                    }}
                    className="p-5 bg-white rounded-2xl border border-slate-200 hover:border-blue-400 shadow-2xs hover:shadow-sm cursor-pointer transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-blue-700 text-sm">
                          {req.requestCode}
                        </span>
                        {renderStatusBadge(req.status)}
                      </div>
                      <h3 className="font-bold text-slate-900 text-base">{req.certificateType.name}</h3>
                      <p className="text-xs text-slate-500">
                        Mục đích: {req.purpose} • Ngày gửi:{" "}
                        {new Date(req.createdAt).toLocaleDateString("vi-VN")}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-blue-50 text-blue-700 transition-colors flex items-center gap-1">
                        Xem chi tiết tiến độ <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function TraCuuPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    }>
      <TraCuuContent />
    </Suspense>
  );
}
