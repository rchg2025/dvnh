import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendAdminPasswordResetOtpEmail } from "@/lib/mail";

// Helper che bớt địa chỉ email để bảo mật: e.g. chuyendoiso@nsgpc.edu.vn -> chuy***@nsgpc.edu.vn
function maskEmail(email: string): string {
  const parts = email.split("@");
  if (parts.length !== 2) return email;
  const name = parts[0];
  const domain = parts[1];
  if (name.length <= 3) {
    return `${name[0]}***@${domain}`;
  }
  return `${name.slice(0, 3)}***@${domain}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, account, identifier, username, otp, newPassword } = body;
    const cleanId = (account || identifier || username || "").trim().toLowerCase();

    // ================= BƯỚC 1: GỬI MÃ OTP VỀ EMAIL =================
    if (action === "send_otp") {
      if (!cleanId) {
        return NextResponse.json(
          { error: "Vui lòng nhập Tên đăng nhập hoặc Email của bạn" },
          { status: 400 }
        );
      }

      // Tìm user theo username hoặc email
      let user = await prisma.adminUser.findFirst({
        where: {
          OR: [
            { username: cleanId },
            { email: cleanId },
          ],
        },
      });

      // Nếu là tài khoản admin mặc định mà chưa có email, tự động gán email từ SMTP / Cấu hình trường
      if (!user && cleanId === "admin") {
        user = await prisma.adminUser.findUnique({
          where: { username: "admin" },
        });
      }

      if (!user) {
        return NextResponse.json(
          { error: `Không tìm thấy tài khoản quản trị nào với thông tin "${cleanId}"` },
          { status: 404 }
        );
      }

      if (!user.active) {
        return NextResponse.json(
          { error: "Tài khoản này hiện đang bị khóa. Vui lòng liên hệ Quản trị viên cấp cao." },
          { status: 403 }
        );
      }

      let targetEmail = user.email?.trim();

      // Nếu user chưa có email trong DB, kiểm tra nếu là tài khoản admin thì lấy email hệ thống
      if (!targetEmail) {
        if (user.username === "admin") {
          // Lấy email từ SMTP_CONFIG
          const smtpSetting = await prisma.systemSetting.findUnique({
            where: { key: "SMTP_CONFIG" },
          });
          if (smtpSetting?.value) {
            try {
              const parsed = JSON.parse(smtpSetting.value);
              if (parsed.user && parsed.user.includes("@")) {
                targetEmail = parsed.user;
              }
            } catch {}
          }
          if (!targetEmail) {
            targetEmail = "chuyendoiso@nsgpc.edu.vn";
          }

          // Cập nhật email vào bản ghi admin
          await prisma.adminUser.update({
            where: { id: user.id },
            data: { email: targetEmail },
          });
        } else {
          return NextResponse.json(
            {
              error:
                "Tài khoản của bạn chưa được liên kết Email để nhận mã OTP. Vui lòng liên hệ Quản trị viên (ADMIN) để cấp lại mật khẩu.",
            },
            { status: 400 }
          );
        }
      }

      // Sinh mã OTP 6 chữ số ngẫu nhiên
      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 phút

      // Lưu OTP vào DB
      await prisma.adminUser.update({
        where: { id: user.id },
        data: {
          resetOtp: otpCode,
          resetOtpExpires: expiresAt,
        },
      });

      // Gửi email
      const sent = await sendAdminPasswordResetOtpEmail({
        toEmail: targetEmail,
        username: user.username,
        fullName: user.fullName,
        otpCode,
      });

      if (!sent) {
        return NextResponse.json(
          {
            error:
              "Không thể gửi email OTP qua máy chủ SMTP. Vui lòng kiểm tra lại cấu hình SMTP hoặc thử lại sau.",
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: `Mã OTP đã được gửi thành công đến email: ${maskEmail(targetEmail)}`,
        maskedEmail: maskEmail(targetEmail),
        username: user.username,
      });
    }

    // ================= BƯỚC 2: XÁC THỰC OTP VÀ ĐẶT LẠI MẬT KHẨU =================
    if (action === "verify_and_reset") {
      const cleanOtp = otp?.trim();
      const cleanPassword = newPassword?.trim();

      if (!cleanId || !cleanOtp || !cleanPassword) {
        return NextResponse.json(
          { error: "Vui lòng nhập đầy đủ mã OTP và mật khẩu mới" },
          { status: 400 }
        );
      }

      if (cleanPassword.length < 6) {
        return NextResponse.json(
          { error: "Mật khẩu mới phải có ít nhất 6 ký tự" },
          { status: 400 }
        );
      }

      const user = await prisma.adminUser.findFirst({
        where: {
          OR: [
            { username: cleanId },
            { email: cleanId },
          ],
        },
      });

      if (!user) {
        return NextResponse.json({ error: "Tài khoản không tồn tại" }, { status: 404 });
      }

      if (!user.resetOtp || !user.resetOtpExpires) {
        return NextResponse.json(
          { error: "Chưa có mã OTP nào được yêu cầu hoặc mã đã được sử dụng. Vui lòng lấy mã mới." },
          { status: 400 }
        );
      }

      if (new Date() > new Date(user.resetOtpExpires)) {
        return NextResponse.json(
          { error: "Mã xác thực OTP đã hết hạn (quá 10 phút). Vui lòng yêu cầu mã OTP mới." },
          { status: 400 }
        );
      }

      if (user.resetOtp !== cleanOtp) {
        return NextResponse.json(
          { error: "Mã OTP xác thực không chính xác. Vui lòng kiểm tra lại hộp thư email." },
          { status: 400 }
        );
      }

      // Hợp lệ -> Đổi mật khẩu và xóa OTP
      await prisma.adminUser.update({
        where: { id: user.id },
        data: {
          passwordHash: cleanPassword,
          resetOtp: null,
          resetOtpExpires: null,
        },
      });

      return NextResponse.json({
        success: true,
        message: "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay với mật khẩu mới.",
      });
    }

    return NextResponse.json({ error: "Hành động không hợp lệ" }, { status: 400 });
  } catch (error: any) {
    console.error("Lỗi quên mật khẩu:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi xử lý yêu cầu đặt lại mật khẩu" }, { status: 500 });
  }
}
