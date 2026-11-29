import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cổng Dịch Vụ Người Học - Đăng ký Giấy xác nhận & Chứng nhận",
  description: "Hệ thống trực tuyến cấp phát Giấy xác nhận, Giấy chứng nhận và Dịch vụ hỗ trợ người học",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className="h-full antialiased font-sans">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
