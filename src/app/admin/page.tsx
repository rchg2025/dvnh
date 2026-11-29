"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  GraduationCap,
  Building2,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [recentRequests, setRecentRequests] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await fetch("/api/admin/stats");
        const data = await res.json();
        if (data.success) {
          setStats(data.stats);
          setRecentRequests(data.recentRequests || []);
          setChartData(data.chartData || []);
        }
      } catch (err) {
        console.error("Lỗi tải dashboard stats:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadStats();
  }, []);

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="text-sm">Đang tải số liệu hệ thống...</span>
      </div>
    );
  }

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            Chờ tiếp nhận
          </span>
        );
      case "PROCESSING":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            Đang xử lý
          </span>
        );
      case "APPROVED":
      case "COMPLETED":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            Đã duyệt
          </span>
        );
      case "REJECTED":
        return (
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            Từ chối
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-8 w-full max-w-[1600px] mx-auto">
      {/* Top Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white rounded-3xl p-6 sm:p-8 shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-blue-200 block">
            Bảng Điều Khiển Hệ Thống
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">
            Chào mừng trở lại, Quản trị viên!
          </h1>
          <p className="text-blue-100 text-xs sm:text-sm mt-1 max-w-xl">
            Có <strong className="text-amber-300 font-bold">{stats?.pendingRequests || 0} hồ sơ</strong> đang chờ tiếp nhận và xử lý.
          </p>
        </div>

        <Link
          href="/admin/ho-so?status=PENDING"
          className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow-md transition-all hover:scale-105 shrink-0"
        >
          Xử lý hồ sơ ngay →
        </Link>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Tổng số hồ sơ
            </span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {stats?.totalRequests || 0}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Tất cả yêu cầu đã tạo</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
              Chờ tiếp nhận
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-600 mt-2">
            {stats?.pendingRequests || 0}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Cần rà soát hồ sơ</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
              Đang xử lý
            </span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-blue-600 mt-2">
            {stats?.processingRequests || 0}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Đang in hoặc ký duyệt</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
              Đã duyệt cấp
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-600 mt-2">
            {stats?.approvedRequests || 0}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">Đã có kết quả cho SV</span>
        </div>
      </div>

      {/* Sub-counters (Sinh viên, Lớp, Khoa) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/admin/sinh-vien"
          className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-blue-400 transition-all flex items-center justify-between group shadow-2xs"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-semibold uppercase">Tổng Sinh viên</div>
              <div className="text-xl font-black text-slate-900">{stats?.totalStudents || 0} HSSV</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
        </Link>

        <Link
          href="/admin/lop"
          className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-blue-400 transition-all flex items-center justify-between group shadow-2xs"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-teal-50 text-teal-600">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-semibold uppercase">Tổng Lớp học</div>
              <div className="text-xl font-black text-slate-900">{stats?.totalClasses || 0} Lớp</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
        </Link>

        <Link
          href="/admin/khoa"
          className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-blue-400 transition-all flex items-center justify-between group shadow-2xs"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-semibold uppercase">Khoa Đào tạo</div>
              <div className="text-xl font-black text-slate-900">{stats?.totalFaculties || 0} Khoa</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
        </Link>
      </div>

      {/* Main Grid: Recent Requests & Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Submissions */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Hồ Sơ Mới Gửi Gần Đây</h2>
              <span className="text-xs text-slate-500">Các yêu cầu mới nhất từ sinh viên</span>
            </div>
            <Link
              href="/admin/ho-so"
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
            >
              Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentRequests.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">Chưa có hồ sơ nào</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentRequests.map((req) => (
                <div
                  key={req.id}
                  className="py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-slate-50/60 p-2 rounded-xl transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-blue-700 text-xs">
                        {req.requestCode}
                      </span>
                      {renderStatusBadge(req.status)}
                    </div>
                    <div className="font-bold text-slate-900 text-sm">
                      {req.student?.fullName}{" "}
                      <span className="font-normal text-slate-500 text-xs">
                        ({req.student?.studentCode} - {req.student?.class?.name})
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">{req.certificateType?.name}</div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <Link
                      href={`/admin/ho-so?id=${req.id}`}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-blue-50 text-blue-700 transition-colors"
                    >
                      Xử lý hồ sơ
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Requests by Certificate Type */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Phân Loại Giấy Tờ</h2>
            <span className="text-xs text-slate-500">Số lượng đơn theo danh mục</span>
          </div>

          <div className="space-y-3">
            {chartData.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">Chưa có số liệu</div>
            ) : (
              chartData.map((item, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700 truncate pr-2">{item.name}</span>
                    <span className="text-blue-700 shrink-0 font-bold">{item.count} đơn</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(10, (item.count / (stats?.totalRequests || 1)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <Link
              href="/admin/loai-giay"
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center justify-between"
            >
              <span>Quản lý danh mục loại giấy</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
