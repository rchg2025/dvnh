"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, FileText, Search, BookOpen, ShieldCheck, Menu, X, Camera } from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Trang chủ", icon: GraduationCap },
    { href: "/dang-ky", label: "Đăng ký giấy tờ", icon: FileText },
    { href: "/tra-cuu", label: "Tra cứu hồ sơ", icon: Search },
    { href: "/chup-anh-the", label: "Chụp ảnh thẻ SV", icon: Camera },
    { href: "/huong-dan", label: "Hướng dẫn & Quy định", icon: BookOpen },
  ];

  const isActive = (path: string) => {
    if (path === "/" && pathname !== "/") return false;
    return pathname.startsWith(path);
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-4">
          {/* Logo & School Name */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-tr from-blue-700 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform shrink-0">
              <GraduationCap className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="shrink-0 whitespace-nowrap">
              <div className="text-[11px] sm:text-xs font-bold tracking-wider text-blue-700 uppercase leading-none">
                Dịch Vụ Người Học
              </div>
              <div className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight mt-0.5">
                Cổng Xác Nhận Sinh Viên
              </div>
            </div>
          </Link>

          {/* Desktop Nav (Menu 1 dòng, không xuống hàng) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 px-3 xl:px-4 py-2 rounded-xl text-xs xl:text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? "bg-blue-50 text-blue-700 font-bold shadow-xs border border-blue-200/60"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? "text-blue-600" : "text-slate-400"}`} />
                  <span className="whitespace-nowrap">{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Action Buttons (Desktop 1 dòng) */}
          <div className="hidden lg:flex items-center gap-2 xl:gap-3 shrink-0">
            <Link
              href="/admin"
              className="flex items-center gap-1.5 px-3.5 xl:px-4 py-2 text-xs xl:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors border border-slate-200 whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="whitespace-nowrap">Cổng Quản trị</span>
            </Link>
            <Link
              href="/dang-ky"
              className="flex items-center gap-1.5 px-4 xl:px-5 py-2 text-xs xl:text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-sm shadow-blue-600/30 hover:shadow-md hover:scale-[1.02] whitespace-nowrap shrink-0"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Đăng ký ngay</span>
            </Link>
          </div>

          {/* Mobile Menu Toggle Button */}
          <div className="lg:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-hidden"
              aria-label="Toggle menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Nav */}
      {isOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2 shadow-xl">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold transition-all ${
                  active ? "bg-blue-50 text-blue-700 shadow-xs" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-5 h-5 text-blue-600 shrink-0" />
                <span>{link.label}</span>
              </Link>
            );
          })}
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            <Link
              href="/admin"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
            >
              <ShieldCheck className="w-4 h-4" />
              Cổng Quản trị
            </Link>
            <Link
              href="/dang-ky"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm"
            >
              <FileText className="w-4 h-4" />
              Đăng ký cấp giấy ngay
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
