"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Users,
  GraduationCap,
  Building2,
  FileCheck2,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
  ShieldCheck,
  Shield,
  ShieldAlert,
  Bell,
  ChevronRight,
  Database,
  Loader2,
  IdCard,
  UserCog,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

interface AdminUserSession {
  username: string;
  fullName: string;
  role: "ADMIN" | "MANAGER";
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const isLoginPage = pathname === "/admin/login";
  const [isCheckingAuth, setIsCheckingAuth] = useState(!isLoginPage);
  const [currentUser, setCurrentUser] = useState<AdminUserSession | null>(null);

  // Đọc trạng thái thu nhỏ / mở rộng sidebar từ localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("admin_sidebar_collapsed");
      if (saved !== null) {
        setIsCollapsed(saved === "true");
      }
    } catch {}
  }, []);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("admin_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  // Phím tắt Ctrl + B hoặc Cmd + B để bật/tắt thu nhỏ menu
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Tự động đóng sidebar mobile khi chuyển trang
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  // Tải số lượng hồ sơ đang chờ duyệt, thông tin user & kiểm tra xác thực
  useEffect(() => {
    if (isLoginPage) {
      setIsCheckingAuth(false);
      return;
    }

    let isMounted = true;
    async function checkAuthAndStats() {
      // Chỉ hiện màn hình loading xác thực ở lần đầu tiên vào trang
      if (!currentUser) {
        setIsCheckingAuth(true);
      }
      try {
        const [resStats, resMe] = await Promise.all([
          fetch("/api/admin/stats"),
          !currentUser ? fetch("/api/admin/me") : Promise.resolve(null),
        ]);

        if (resStats.status === 401 || (resMe && resMe.status === 401)) {
          window.location.href = "/admin/login";
          return;
        }

        const dataStats = await resStats.json();
        if (isMounted && dataStats.success && dataStats.stats) {
          setPendingCount(dataStats.stats.pendingRequests || 0);
        }

        if (resMe) {
          const dataMe = await resMe.json();
          if (isMounted && dataMe.authenticated && dataMe.user) {
            setCurrentUser(dataMe.user);
          }
        }
      } catch {
        // Bỏ qua lỗi kết nối mạng tạm thời
      } finally {
        if (isMounted) {
          setIsCheckingAuth(false);
        }
      }
    }

    checkAuthAndStats();

    return () => {
      isMounted = false;
    };
  }, [pathname, isLoginPage]);

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {}
    window.location.href = "/admin/login";
  };

  // Trang đăng nhập: trả về children trực tiếp không kèm thanh điều hướng admin
  if (isLoginPage) {
    return <>{children}</>;
  }

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-slate-300 gap-3">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 animate-pulse">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div className="text-sm font-semibold text-slate-200">Đang xác thực quyền Quản trị...</div>
        <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
      </div>
    );
  }

  // Phân quyền danh mục menu:
  // ADMIN: Toàn quyền (bao gồm Cài đặt & Drive, Quản lý thành viên)
  // MANAGER: Không hiển thị Cài đặt & Drive, Không hiển thị Quản lý thành viên
  const menuItems = [
    { href: "/admin", label: "Tổng quan", icon: LayoutDashboard },
    {
      href: "/admin/ho-so",
      label: "Quản lý Hồ sơ",
      icon: FileText,
      badge: pendingCount > 0 ? pendingCount : null,
    },
    { href: "/admin/the-sinh-vien", label: "Ảnh Thẻ Sinh viên", icon: IdCard },
    { href: "/admin/sinh-vien", label: "Quản lý Sinh viên", icon: Users },
    { href: "/admin/lop", label: "Quản lý Lớp học", icon: GraduationCap },
    { href: "/admin/khoa", label: "Quản lý Khoa", icon: Building2 },
    { href: "/admin/loai-giay", label: "Quản lý Loại giấy", icon: FileCheck2 },
    ...(currentUser?.role === "ADMIN"
      ? [
          { href: "/admin/thanh-vien", label: "Quản lý Thành viên", icon: UserCog },
          { href: "/admin/cai-dat", label: "Cài đặt & Google Drive", icon: Settings },
        ]
      : []),
  ];

  // Kiểm tra nếu MANAGER truy cập trái phép vào trang Cài đặt hoặc Quản lý thành viên
  const isManagerRestricted =
    currentUser?.role === "MANAGER" &&
    (pathname.startsWith("/admin/cai-dat") || pathname.startsWith("/admin/thanh-vien"));

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* ================= SIDEBAR (DESKTOP) ================= */}
      {/* Cố định h-screen sticky top-0, hỗ trợ thu gọn/mở rộng linh hoạt */}
      <aside
        className={`hidden lg:flex lg:flex-col ${
          isCollapsed ? "w-20" : "w-64"
        } h-screen sticky top-0 bg-slate-900 text-slate-300 border-r border-slate-800 shrink-0 select-none z-30 transition-all duration-300 ease-in-out`}
      >
        {/* Brand */}
        <div
          className={`h-20 shrink-0 flex items-center ${
            isCollapsed ? "justify-center px-2" : "justify-between px-5"
          } border-b border-slate-800 transition-all duration-300`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md shrink-0 transition-transform ${
                currentUser?.role === "ADMIN"
                  ? "bg-purple-600 shadow-purple-500/30"
                  : "bg-blue-600 shadow-blue-500/30"
              }`}
              title={currentUser?.role === "ADMIN" ? "Quản trị viên (ADMIN)" : "Cán bộ quản lý (MANAGER)"}
            >
              {currentUser?.role === "ADMIN" ? (
                <ShieldCheck className="w-6 h-6" />
              ) : (
                <Shield className="w-6 h-6" />
              )}
            </div>
            {!isCollapsed && (
              <div className="min-w-0 transition-opacity duration-200">
                <div className="text-white font-extrabold text-sm tracking-wide flex items-center gap-1.5 truncate">
                  <span>{currentUser?.role === "ADMIN" ? "QUẢN TRỊ VIÊN" : "CÁN BỘ QUẢN LÝ"}</span>
                </div>
                <div className="text-[11px] text-blue-400 font-medium truncate max-w-[130px]">
                  {currentUser?.fullName || "Dịch Vụ Người Học"}
                </div>
              </div>
            )}
          </div>
          {!isCollapsed && (
            <button
              onClick={toggleSidebar}
              title="Thu nhỏ thanh menu (Ctrl + B)"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
              aria-label="Thu nhỏ thanh menu"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`relative flex items-center ${
                  isCollapsed ? "justify-center px-0 py-3" : "justify-between px-3.5 py-2.5"
                } rounded-xl text-sm font-medium transition-all group ${
                  active
                    ? "bg-blue-600 text-white font-semibold shadow-xs"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
                }`}
              >
                <div className={`flex items-center ${isCollapsed ? "justify-center" : "gap-3"}`}>
                  <Icon className={`w-4 h-4 ${active ? "text-white" : "text-slate-400 group-hover:text-slate-200"}`} />
                  {!isCollapsed && <span>{item.label}</span>}
                </div>
                {item.badge !== null && item.badge !== undefined && (
                  isCollapsed ? (
                    <span className="absolute top-1.5 right-2 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold bg-amber-500 text-slate-950 flex items-center justify-center shadow-xs">
                      {item.badge}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-slate-950">
                      {item.badge}
                    </span>
                  )
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer info & Logout - CỐ ĐỊNH LUÔN HIỂN THỊ ĐÁY DESKTOP */}
        <div className="shrink-0 mt-auto p-3 border-t border-slate-800 bg-slate-900 space-y-2">
          {isCollapsed ? (
            <>
              <button
                onClick={toggleSidebar}
                title="Mở rộng menu (Ctrl + B)"
                className="flex items-center justify-center w-full p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors border border-slate-800"
              >
                <PanelLeftOpen className="w-4 h-4 text-blue-400" />
              </button>

              <Link
                href="/"
                target="_blank"
                title="Xem Cổng Sinh viên"
                className="flex items-center justify-center w-full p-2.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors border border-slate-800"
              >
                <ExternalLink className="w-4 h-4 text-blue-400" />
              </Link>

              <button
                onClick={handleLogout}
                title="Đăng xuất tài khoản"
                className="flex items-center justify-center w-full p-2.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={toggleSidebar}
                className="flex items-center justify-between w-full px-3.5 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-xl transition-colors"
              >
                <span className="flex items-center gap-2">
                  <PanelLeftClose className="w-4 h-4 text-slate-400" /> Thu nhỏ menu
                </span>
                <span className="text-[10px] text-slate-500 font-mono">Ctrl+B</span>
              </button>

              <Link
                href="/"
                target="_blank"
                className="flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl transition-colors border border-slate-800/80"
              >
                <span className="flex items-center gap-2">
                  <ExternalLink className="w-4 h-4 text-blue-400" /> Xem Cổng Sinh viên
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
              </Link>

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 w-full px-3.5 py-2.5 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 rounded-xl transition-colors"
              >
                <LogOut className="w-4 h-4" /> Đăng xuất tài khoản
              </button>
            </>
          )}
        </div>
      </aside>

      {/* ================= MOBILE SIDEBAR ================= */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs"
            onClick={() => setIsSidebarOpen(false)}
          />
          <aside className="relative flex-1 flex flex-col max-w-xs w-full bg-slate-900 text-slate-300 z-10 h-full">
            <div className="h-16 shrink-0 flex items-center justify-between px-6 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-blue-500" />
                <span className="font-bold text-white text-sm">
                  {currentUser?.role === "ADMIN" ? "Quản Trị Viên" : "Cán Bộ Quản Lý"}
                </span>
              </div>
              <button
                onClick={() => setIsSidebarOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      active ? "bg-blue-600 text-white font-semibold" : "text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500 text-slate-950">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="shrink-0 mt-auto p-4 border-t border-slate-800 space-y-2">
              <Link
                href="/"
                target="_blank"
                onClick={() => setIsSidebarOpen(false)}
                className="flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl"
              >
                <span className="flex items-center gap-2">
                  <ExternalLink className="w-3.5 h-3.5" /> Xem Cổng Sinh viên
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
              </Link>

              <button
                onClick={() => {
                  setIsSidebarOpen(false);
                  handleLogout();
                }}
                className="flex items-center gap-2 w-full px-3.5 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-950/30 rounded-xl"
              >
                <LogOut className="w-4 h-4" /> Đăng xuất tài khoản
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ================= MAIN CONTENT AREA ================= */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 sm:h-20 bg-white border-b border-slate-200 px-3 sm:px-8 flex items-center justify-between sticky top-0 z-20 shadow-2xs">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* Nút thu nhỏ / mở rộng sidebar trên desktop */}
            <button
              onClick={toggleSidebar}
              className="hidden lg:flex p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 items-center justify-center border border-slate-200/80"
              title={isCollapsed ? "Mở rộng thanh menu (Ctrl + B)" : "Thu nhỏ thanh menu (Ctrl + B)"}
              aria-label="Thu nhỏ/Mở rộng menu"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-5 h-5 text-blue-600" />
              ) : (
                <PanelLeftClose className="w-5 h-5 text-slate-600" />
              )}
            </button>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-bold text-slate-900 truncate">
                Hệ Thống Quản Lý Dịch Vụ Người Học
              </h2>
              <div className="text-[11px] sm:text-xs text-slate-500 hidden sm:block truncate">
                Hệ thống tiếp nhận, duyệt và cấp giấy xác nhận trực tuyến
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors border border-slate-200 shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Cổng Sinh viên
            </Link>

            <div className="flex items-center gap-2 sm:gap-2.5 pl-2 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-slate-900 leading-tight">
                  {currentUser?.fullName || "Quản trị viên"}
                </div>
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  {currentUser?.role === "ADMIN" ? "Quản trị tối cao (ADMIN)" : "Cán bộ quản lý (MANAGER)"}
                </div>
              </div>

              <div
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl font-bold text-xs flex items-center justify-center border shadow-xs shrink-0 ${
                  currentUser?.role === "ADMIN"
                    ? "bg-purple-100 text-purple-700 border-purple-200"
                    : "bg-blue-100 text-blue-700 border-blue-200"
                }`}
                title={currentUser?.fullName || "Quản trị viên"}
              >
                {currentUser?.username?.slice(0, 2).toUpperCase() || "AD"}
              </div>
            </div>
          </div>
        </header>

        {/* Child Pages or Restricted Banner */}
        <main className="flex-1 p-4 sm:p-8 overflow-y-auto">
          {isManagerRestricted ? (
            <div className="max-w-xl mx-auto my-12 p-8 bg-white rounded-3xl border-2 border-rose-200 shadow-sm text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Không có quyền truy cập khu vực này</h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Tài khoản của bạn thuộc vai trò <strong>Cán bộ Quản lý (MANAGER)</strong>. Khu vực Cài đặt hệ thống & Google Drive hoặc Quản lý thành viên chỉ dành riêng cho <strong>Quản trị viên (ADMIN)</strong>.
              </p>
              <button
                onClick={() => router.push("/admin")}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all"
              >
                Quay lại Trang tổng quan
              </button>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}

