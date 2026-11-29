import Link from "next/link";
import { GraduationCap, MapPin, Phone, Mail, Clock, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-auto border-t border-slate-800">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <div className="text-white font-bold text-lg leading-tight">DỊCH VỤ NGƯỜI HỌC</div>
                <div className="text-xs text-blue-400 font-medium">Hệ Thống Trực Tuyến</div>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Cổng tiếp nhận và xử lý thủ tục hành chính trực tuyến cho Học sinh - Sinh viên. Đơn giản, tiện lợi, minh bạch và nhanh chóng.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h3 className="text-white font-semibold text-sm tracking-wider uppercase">Dịch Vụ Trực Tuyến</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/dang-ky" className="hover:text-white transition-colors">
                  Đăng ký cấp giấy xác nhận
                </Link>
              </li>
              <li>
                <Link href="/tra-cuu" className="hover:text-white transition-colors">
                  Tra cứu tiến độ hồ sơ
                </Link>
              </li>
              <li>
                <Link href="/huong-dan" className="hover:text-white transition-colors">
                  Quy trình và Thời hạn giải quyết
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-white transition-colors flex items-center gap-1.5 text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5" /> Dành cho Cán bộ Quản trị
                </Link>
              </li>
            </ul>
          </div>

          {/* Locations */}
          <div className="space-y-3">
            <h3 className="text-white font-semibold text-sm tracking-wider uppercase">Cơ Sở Đào Tạo</h3>
            <div className="space-y-2.5 text-xs sm:text-sm text-slate-400">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-200">Cơ sở 1 (Cao Lỗ):</strong>
                  <p>47 Cao Lỗ, Phường Chánh Hưng, TP.HCM</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-200">Cơ sở 2 (Bùi Minh Trực):</strong>
                  <p>89-91 Bùi Minh Trực, Phường Bình Đông, TP.HCM</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-200">Cơ sở 3 (Tạ Quang Bửu):</strong>
                  <p>1022 Tạ Quang Bửu, Phường Bình Đông, TP.HCM</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-200">Cơ sở 4, 5 (CMT8):</strong>
                  <p>648/28 Cách Mạng Tháng Tám, Phường Nhiêu Lộc, TP.HCM</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-200">Cơ sở 6, 7 (Phan Văn Trị):</strong>
                  <p>235 Phan Văn Trị, Phường Bình Lợi Trung, TP.HCM</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Support */}
          <div className="space-y-3">
            <h3 className="text-white font-semibold text-sm tracking-wider uppercase">Bộ Phận Hỗ Trợ</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Hotline: 028.3868.xxxx - 0909.xxx.xxx</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                <span>dichvunguoidung@truong.edu.vn</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>
                  Giờ làm việc: Thứ 2 - Thứ 6<br />
                  Sáng: 07:30 - 11:30 | Chiều: 13:00 - 17:00
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 text-xs text-slate-500 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2026 Cổng Dịch vụ Người học. Toàn quyền bảo lưu.</p>
          <div className="flex gap-4">
            <span className="text-emerald-400 font-medium flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Hệ thống trực tuyến 24/7
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
