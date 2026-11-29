import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import Link from "next/link";
import {
  BookOpen,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  Building,
} from "lucide-react";

export default function HuongDanPage() {
  const faqs = [
    {
      q: "Tôi có cần tạo tài khoản để đăng ký không?",
      a: "Không cần. Bạn chỉ cần nhập chính xác Mã HSSV (được cấp khi nhập học). Hệ thống sẽ tự động tra cứu họ tên, lớp, khoa và niên khóa của bạn.",
    },
    {
      q: "Sau khi đăng ký xong, làm thế nào để biết giấy tờ đã có chưa?",
      a: "Sau khi bấm gửi đơn, bạn sẽ nhận được một Mã hồ sơ duy nhất (ví dụ: HS-202611-0001). Bạn vào mục 'Tra cứu hồ sơ' trên thanh menu, nhập mã này để xem tiến trình và tải file kết quả khi đã được duyệt.",
    },
    {
      q: "Giấy tờ tải lên minh chứng sẽ được lưu ở đâu?",
      a: "Tất cả file hình ảnh CCCD, đơn vay vốn, lệnh NVQS do sinh viên tải lên được lưu trữ trực tiếp trên hệ thống Google Team Drive của Nhà trường, đảm bảo an toàn, không bị thất lạc.",
    },
    {
      q: "Tôi muốn nhận bản giấy có đóng dấu mộc đỏ thì làm thế nào?",
      a: "Sau khi tra cứu thấy trạng thái 'Đã duyệt & Cấp giấy', bạn có thể đến trực tiếp Văn phòng tiếp nhận tại cơ sở bạn theo học (Cơ sở 1: 47 Cao Lỗ, Cơ sở 2: 89-91 Bùi Minh Trực hoặc Cơ sở 3: 1022 Tạ Quang Bửu), xuất trình Thẻ HSSV hoặc CCCD và đọc Mã hồ sơ để nhận bản cứng.",
    },
    {
      q: "Thời gian xử lý hồ sơ mất bao lâu?",
      a: "Thông thường từ 1 đến 2 ngày làm việc (không tính Thứ 7, Chủ nhật và ngày lễ). Trường hợp cần gấp để nộp hồ sơ nghĩa vụ quân sự hoặc ngân hàng, bạn có thể ghi rõ trong mục 'Ghi chú thêm'.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-10 max-w-[1600px] mx-auto w-full space-y-10">
        <div className="text-center sm:text-left">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-700 block">
            Dành cho Người học
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 mt-1">
            Hướng Dẫn & Quy Định Cấp Giấy Tờ
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Tổng hợp các quy định, biểu mẫu và câu hỏi thường gặp khi xin cấp Giấy xác nhận, Giấy chứng nhận tại trường.
          </p>
        </div>

        {/* Các lưu ý quan trọng */}
        <div className="bg-amber-50 rounded-2xl p-6 border border-amber-200 text-amber-900 space-y-3">
          <div className="flex items-center gap-2 font-bold text-base text-amber-900">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            Lưu ý quan trọng đối với Học sinh - Sinh viên
          </div>
          <ul className="list-disc pl-5 text-xs sm:text-sm space-y-2 text-amber-800">
            <li>
              Chỉ những sinh viên có trạng thái <strong>&ldquo;Đang học&rdquo;</strong> mới đủ điều kiện xin cấp Giấy xác nhận sinh viên vay vốn và tạm hoãn NVQS.
            </li>
            <li>
              Sinh viên đang trong thời gian tạm nghỉ học, bảo lưu hoặc thôi học sẽ không được cấp giấy xác nhận theo học.
            </li>
            <li>
              Ảnh chụp minh chứng nộp kèm (CCCD, đơn mẫu) phải rõ nét, ngay ngắn, không bị mờ nhòe hay cắt góc.
            </li>
            <li>
              Mỗi sinh viên cần tự lưu lại <strong>Mã hồ sơ (HS-...)</strong> ngay khi đăng ký thành công để làm cơ sở tra cứu và nhận kết quả.
            </li>
          </ul>
        </div>

        {/* Các loại giấy tờ và mục đích sử dụng */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            Mục đích và Thời hạn các loại giấy xác nhận
          </h2>

          <div className="space-y-4 text-xs sm:text-sm text-slate-700">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <strong className="text-blue-700 font-bold block text-sm">
                1. Giấy xác nhận tạm hoãn Nghĩa vụ Quân sự (NVQS):
              </strong>
              <p>
                Dành cho nam sinh viên nộp cho Ban Chỉ huy Quân sự xã/phường nơi đăng ký hộ khẩu thường trú. Giấy cấp 01 lần cho mỗi đợt khám/gọi tuyển quân trong năm học.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <strong className="text-blue-700 font-bold block text-sm">
                2. Giấy xác nhận vay vốn Ngân hàng Chính sách Xã hội:
              </strong>
              <p>
                Cấp theo mẫu quy định của NHCSXH để làm thủ tục giải ngân vốn vay ưu đãi học sinh sinh viên có hoàn cảnh khó khăn hoặc thuộc hộ nghèo, cận nghèo.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <strong className="text-blue-700 font-bold block text-sm">
                3. Giấy chứng nhận tốt nghiệp tạm thời:
              </strong>
              <p>
                Cấp cho sinh viên đã có quyết định công nhận tốt nghiệp, dùng để bổ sung hồ sơ xin việc làm hoặc học tiếp lên bậc học cao hơn trong thời gian chờ in bằng tốt nghiệp chính thức.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <strong className="text-blue-700 font-bold block text-sm">
                4. Cấp bản sao / Bảng điểm học tập:
              </strong>
              <p>
                Cấp bản chính có dấu giáp lai và dấu đỏ phục vụ ứng tuyển doanh nghiệp, xin học bổng hoặc chuyển trường.
              </p>
            </div>
          </div>
        </div>

        {/* FAQs */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-blue-600" />
            Câu hỏi thường gặp (FAQ)
          </h2>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div key={idx} className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-start gap-2">
                  <span className="text-blue-600 font-mono font-bold shrink-0">Q{idx + 1}.</span>
                  {faq.q}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 pl-6 mt-1.5 leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="text-center pt-4">
          <Link
            href="/dang-ky"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-600/30 transition-all hover:scale-105"
          >
            <FileText className="w-4 h-4" /> Bắt đầu đăng ký cấp giấy ngay
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
