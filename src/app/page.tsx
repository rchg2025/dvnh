import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  FileText,
  Search,
  Clock,
  ArrowRight,
  PhoneCall,
  Sparkles,
  Camera,
} from "lucide-react";
import { prisma } from "@/lib/db";

export default async function HomePage() {
  // Lấy danh mục các loại giấy từ DB
  const certTypes = await prisma.certificateType.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });

  const studentCount = await prisma.student.count();
  const classCount = await prisma.class.count();
  const facultyCount = await prisma.faculty.count();

  // Lấy thông tin cấu hình trường học
  const schoolSetting = await prisma.systemSetting.findUnique({
    where: { key: "SCHOOL_INFO" },
  });
  let schoolInfo: any = null;
  if (schoolSetting?.value) {
    try {
      schoolInfo = JSON.parse(schoolSetting.value);
    } catch {}
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* ================= HERO SECTION ================= */}
        <section className="relative overflow-hidden bg-gradient-to-b from-blue-900 via-blue-800 to-indigo-900 text-white py-16 sm:py-24">
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff15_1px,transparent_1px)] [background-size:20px_20px] opacity-40"></div>

          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-blue-200 text-xs sm:text-sm font-medium mb-6 border border-white/15">
              <Sparkles className="w-4 h-4 text-amber-300" />
              Cổng dịch vụ hành chính trực tuyến 24/7 dành cho Người học
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight max-w-4xl mx-auto">
              Đăng Ký & Nhận Giấy Xác Nhận Sinh Viên Nhanh Chóng
            </h1>

            <p className="mt-5 text-base sm:text-xl text-blue-100 max-w-2xl mx-auto font-light leading-relaxed">
              Không cần xếp hàng, không cần tài khoản đăng nhập phức tạp. Chỉ cần tra cứu Mã HSSV để làm hồ sơ, tải lên minh chứng lên Google Team Drive và nhận giấy xác nhận tận tay hoặc tải trực tuyến.
            </p>

            {/* CTA Buttons */}
            <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/dang-ky"
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-base shadow-lg shadow-amber-400/25 hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center gap-2"
              >
                <FileText className="w-5 h-5 text-slate-900" />
                Đăng ký cấp giấy ngay
              </Link>

              <Link
                href="/chup-anh-the"
                className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-base shadow-lg shadow-blue-600/30 hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center gap-2"
              >
                <Camera className="w-5 h-5" />
                Chụp ảnh làm thẻ SV
              </Link>

              <Link
                href="/tra-cuu"
                className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-base backdrop-blur-md border border-white/20 transition-all flex items-center justify-center gap-2"
              >
                <Search className="w-5 h-5" />
                Tra cứu hồ sơ
              </Link>
            </div>

            {/* Quick stats counter */}
            <div className="mt-14 pt-8 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto text-center">
              <div>
                <div className="text-2xl sm:text-3xl font-black text-amber-300">{studentCount}+</div>
                <div className="text-xs text-blue-200 mt-1">Học sinh - Sinh viên</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-black text-white">{classCount}</div>
                <div className="text-xs text-blue-200 mt-1">Lớp học các cơ sở</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-black text-white">{facultyCount}</div>
                <div className="text-xs text-blue-200 mt-1">Khoa đào tạo</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-black text-emerald-400">1 - 2 ngày</div>
                <div className="text-xs text-blue-200 mt-1">Thời gian giải quyết</div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= 4-STEP PROCEDURE ================= */}
        <section className="py-14 sm:py-20 bg-white">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="text-blue-700 font-bold text-xs uppercase tracking-widest block">
                Quy Trình 4 Bước
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-2">
                Đăng Ký & Nhận Kết Quả Dễ Dàng
              </h2>
              <p className="text-slate-600 text-sm sm:text-base mt-2">
                Quy trình số hóa giúp sinh viên tiết kiệm thời gian, theo dõi tiến độ công khai và nhận giấy tờ đúng hẹn.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-400 transition-all hover:shadow-md group">
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 font-black text-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  1
                </div>
                <h3 className="font-bold text-slate-900 text-lg mb-2">Tra cứu Mã HSSV</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Nhập mã HSSV để hệ thống tự động điền họ tên, lớp, khoa và cơ sở đào tạo, không cần đăng nhập.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-400 transition-all hover:shadow-md group">
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 font-black text-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  2
                </div>
                <h3 className="font-bold text-slate-900 text-lg mb-2">Chọn Loại Giấy Tờ</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Chọn mẫu giấy xác nhận vay vốn, tạm hoãn NVQS, xác nhận sinh viên hoặc bảng điểm theo nhu cầu.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-400 transition-all hover:shadow-md group">
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 font-black text-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  3
                </div>
                <h3 className="font-bold text-slate-900 text-lg mb-2">Tải Lên Minh Chứng</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Đính kèm ảnh chụp CCCD, đơn mẫu... Tự động lưu trữ an toàn trên Google Team Drive của trường.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-400 transition-all hover:shadow-md group">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 font-black text-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  4
                </div>
                <h3 className="font-bold text-slate-900 text-lg mb-2">Nhận Giấy & Tải Về</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Tra cứu bằng mã hồ sơ để theo dõi tiến độ và tải giấy xác nhận điện tử có chữ ký số mọi lúc mọi nơi.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ================= CERTIFICATE TYPES LIST ================= */}
        <section className="py-14 sm:py-20 bg-slate-100/70 border-t border-slate-200">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-10">
              <div>
                <span className="text-blue-700 font-bold text-xs uppercase tracking-widest block">
                  Danh Mục Cung Cấp
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
                  Các Loại Giấy Xác Nhận & Chứng Nhận
                </h2>
              </div>
              <Link
                href="/dang-ky"
                className="text-sm font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1"
              >
                Đăng ký ngay <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {certTypes.map((cert) => (
                <div
                  key={cert.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-mono font-bold">
                        {cert.code}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {cert.fee === 0 ? "Miễn phí" : `${cert.fee.toLocaleString("vi-VN")} đ`}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-lg leading-snug">
                      {cert.name}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                      {cert.description}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      Giải quyết: {cert.processingDays} ngày
                    </span>
                    <Link
                      href="/dang-ky"
                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                    >
                      Đăng ký
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= CAMPUSES & SUPPORT BANNER ================= */}
        <section className="py-14 sm:py-20 bg-white">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-8 sm:p-12 shadow-xl">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
                <div className="space-y-4">
                  <span className="text-amber-400 font-bold text-xs uppercase tracking-widest block">
                    Thông Tin Trực Tuyến & Trực Tiếp
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                    Cần Hỗ Trợ Nhanh Hoặc Nhận Bản Cứng?
                  </h2>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                    Sinh viên có thể nhận bản điện tử trên cổng trực tuyến hoặc mang Thẻ HSSV đến trực tiếp Văn phòng Đào tạo tại cơ sở đang theo học để nhận bản giấy có đóng dấu đỏ.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <PhoneCall className="w-4 h-4 text-amber-400" />
                      <span>Hotline: {schoolInfo?.hotline || "028.3868.9999"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-400" />
                      <span>{schoolInfo?.workingHours || "Thứ 2 - Thứ 6 (Giờ hành chính)"}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/15">
                  <h3 className="font-bold text-base text-white border-b border-white/20 pb-2">
                    Địa chỉ tiếp nhận trực tiếp:
                  </h3>
                  <div className="space-y-3 text-xs sm:text-sm text-slate-200">
                    {schoolInfo?.addressCampus1 && (
                      <div>
                        <strong className="text-amber-300 block">Cơ sở 1 (Cao Lỗ):</strong>
                        <span>{schoolInfo.addressCampus1}</span>
                      </div>
                    )}
                    {schoolInfo?.addressCampus2 && (
                      <div>
                        <strong className="text-amber-300 block">Cơ sở 2 (Bùi Minh Trực):</strong>
                        <span>{schoolInfo.addressCampus2}</span>
                      </div>
                    )}
                    {schoolInfo?.addressCampus3 && (
                      <div>
                        <strong className="text-amber-300 block">Cơ sở 3 (Tạ Quang Bửu):</strong>
                        <span>{schoolInfo.addressCampus3}</span>
                      </div>
                    )}
                    {schoolInfo?.addressCampus4 && (
                      <div>
                        <strong className="text-amber-300 block">Cơ sở 4:</strong>
                        <span>{schoolInfo.addressCampus4}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer initialInfo={schoolInfo} />
    </div>
  );
}
