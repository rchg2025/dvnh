import nodemailer from "nodemailer";
import { prisma } from "@/lib/db";

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  senderName: string;
}

/**
 * Lấy cấu hình SMTP từ database (SystemSetting) hoặc fallback sang process.env
 */
export async function getSmtpConfig(): Promise<SmtpConfig> {
  let host = process.env.SMTP_HOST || "smtp.gmail.com";
  let port = Number(process.env.SMTP_PORT || "465");
  let user = process.env.SMTP_USER || "";
  let pass = process.env.SMTP_PASS || "";
  let senderName = process.env.SMTP_SENDER_NAME || "Hệ thống Dịch Vụ Người Học";

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "SMTP_CONFIG" },
    });

    if (setting?.value) {
      const parsed = JSON.parse(setting.value);
      if (parsed.host) host = parsed.host;
      if (parsed.port) port = Number(parsed.port);
      if (parsed.user) user = parsed.user;
      if (parsed.pass) pass = parsed.pass;
      if (parsed.senderName) senderName = parsed.senderName;
    }
  } catch (err) {
    console.error("Lỗi đọc cấu hình SMTP từ database:", err);
  }

  const secure = port === 465;

  return { host, port, secure, user, pass, senderName };
}

/**
 * Tạo Nodemailer Transporter từ cấu hình
 */
export async function createTransporter(customConfig?: Partial<SmtpConfig>) {
  const config = customConfig
    ? { ...(await getSmtpConfig()), ...customConfig }
    : await getSmtpConfig();

  if (!config.user || !config.pass) {
    throw new Error("Chưa cấu hình tài khoản Email hoặc Mật khẩu ứng dụng (App Password) cho SMTP.");
  }

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      rejectUnauthorized: false, // Hỗ trợ chứng chỉ self-signed nếu có
    },
  });
}

/**
 * Gửi email thông báo
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}) {
  const config = await getSmtpConfig();
  const transporter = await createTransporter();

  const fromAddress = `"${config.senderName}" <${config.user}>`;

  const info = await transporter.sendMail({
    from: fromAddress,
    to,
    subject,
    text: text || html?.replace(/<[^>]*>?/gm, ""),
    html: html || text,
  });

  return info;
}

/**
 * Kiểm tra kết nối SMTP server
 */
export async function testSmtpConnection(customConfig?: Partial<SmtpConfig>): Promise<{
  success: boolean;
  message: string;
}> {
  try {
    const transporter = await createTransporter(customConfig);
    await transporter.verify();
    return {
      success: true,
      message: "Kết nối tới SMTP Server thành công! Sẵn sàng gửi thư.",
    };
  } catch (error: any) {
    return {
      success: false,
      message: `Kết nối SMTP thất bại: ${error.message || "Kiểm tra lại User / Mật khẩu ứng dụng"}`,
    };
  }
}

/**
 * Gửi email thông báo trạng thái hồ sơ ảnh thẻ sinh viên
 */
export async function sendStudentCardStatusEmail({
  studentName,
  studentCode,
  email,
  status,
  adminNote,
  className,
  facultyName,
  campusName,
}: {
  studentName: string;
  studentCode: string;
  email: string;
  status: "SUBMITTED" | "PRINTED" | "REJECTED";
  adminNote?: string;
  className?: string;
  facultyName?: string;
  campusName?: string;
}) {
  if (!email || !email.includes("@")) {
    console.log(`[Email] Bỏ qua gửi email do sinh viên chưa có email hợp lệ (${studentCode})`);
    return;
  }

  // Lấy thông tin đơn vị từ SCHOOL_INFO
  let schoolInfo: any = {
    schoolName: "TRƯỜNG CAO ĐẲNG BÁCH KHOA NAM SÀI GÒN",
    departmentName: "PHÒNG HỌC SINH SINH VIÊN",
    addressCampus1: "47 Cao Lỗ, Phường Chánh Hưng, TP.HCM",
    addressCampus2: "89-91 Bùi Minh Trực, Phường Bình Đông, TP.HCM",
    addressCampus3: "1022 Tạ Quang Bửu, Phường Bình Đông, TP.HCM",
    hotline: "028.3868.9999 - 0909.123.456",
    email: "hssv@nsgpc.edu.vn",
    workingHours: "Thứ 2 - Thứ 6 (Sáng 07:30 - 11:30, Chiều 13:00 - 17:00)",
  };

  try {
    const s = await prisma.systemSetting.findUnique({
      where: { key: "SCHOOL_INFO" },
    });
    if (s?.value) {
      schoolInfo = { ...schoolInfo, ...JSON.parse(s.value) };
    }
  } catch {}

  let subject = "";
  let badgeColor = "#2563eb";
  let statusText = "";
  let messageContent = "";

  if (status === "PRINTED") {
    subject = `[Dịch Vụ Người Học] Thẻ sinh viên của bạn đã in hoàn tất - ${studentName} (${studentCode})`;
    badgeColor = "#16a34a";
    statusText = "ĐÃ IN THẺ HOÀN TẤT";
    messageContent = `
      <p style="margin: 0 0 12px 0; font-size: 15px; color: #1e293b;">
        Xin chúc mừng <strong>${studentName}</strong>, thẻ sinh viên của bạn đã được in hoàn tất và sẵn sàng để nhận!
      </p>
      <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; margin: 16px 0;">
        <h4 style="margin: 0 0 8px 0; color: #166534; font-size: 14px;">📍 Hướng dẫn nhận Thẻ Sinh Viên:</h4>
        <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #334155; line-height: 1.6;">
          <li><strong>Địa điểm nhận:</strong> Văn phòng ${schoolInfo.departmentName} tại cơ sở bạn đang theo học.</li>
          <li><strong>Cơ sở 1 (Cao Lỗ):</strong> ${schoolInfo.addressCampus1}</li>
          <li><strong>Cơ sở 2 (Bùi Minh Trực):</strong> ${schoolInfo.addressCampus2}</li>
          <li><strong>Cơ sở 3 (Tạ Quang Bửu):</strong> ${schoolInfo.addressCampus3}</li>
          <li><strong>Giờ tiếp nhận:</strong> ${schoolInfo.workingHours}</li>
          <li><strong>Giấy tờ mang theo:</strong> Căn cước công dân (CCCD) hoặc giấy tờ tùy thân có ảnh để đối chiếu.</li>
        </ul>
      </div>
      ${
        adminNote
          ? `<p style="background: #f8fafc; padding: 12px; border-left: 4px solid #3b82f6; font-size: 13px; color: #475569; margin: 12px 0;"><strong>Ghi chú từ cán bộ quản lý:</strong> ${adminNote}</p>`
          : ""
      }
    `;
  } else if (status === "REJECTED") {
    subject = `[Dịch Vụ Người Học] Yêu cầu chụp lại ảnh thẻ sinh viên - ${studentName} (${studentCode})`;
    badgeColor = "#dc2626";
    statusText = "YÊU CẦU CHỤP LẠI ẢNH";
    messageContent = `
      <p style="margin: 0 0 12px 0; font-size: 15px; color: #1e293b;">
        Chào bạn <strong>${studentName}</strong>, ảnh chụp làm thẻ sinh viên của bạn chưa đạt yêu cầu chuẩn in thẻ.
      </p>
      <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 16px; margin: 16px 0;">
        <h4 style="margin: 0 0 8px 0; color: #991b1b; font-size: 14px;">⚠️ Lý do từ Cán bộ Quản lý:</h4>
        <p style="margin: 0; font-size: 13px; color: #b91c1c; font-weight: 600;">
          ${adminNote || "Ảnh chưa đạt chuẩn (bị mờ, tối, ngược sáng hoặc sai khung tỷ lệ 3x4)."}
        </p>
      </div>
      <div style="margin: 20px 0; text-align: center;">
        <a href="https://dvnh.nsgpc.edu.vn/chup-anh-the?mssv=${encodeURIComponent(studentCode)}" style="background-color: #2563eb; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 10px; font-weight: bold; font-size: 14px; display: inline-block;">
          📸 Bấm vào đây để Chụp lại Ảnh Thẻ
        </a>
      </div>
      <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
        * Lưu ý khi chụp lại: Đứng nơi có đủ ánh sáng, nhìn thẳng vào camera, giữ yên khuôn mặt nằm trong khung oval hướng dẫn màu vàng.
      </p>
    `;
  } else {
    // SUBMITTED
    subject = `[Dịch Vụ Người Học] Tiếp nhận hồ sơ ảnh thẻ sinh viên - ${studentName} (${studentCode})`;
    badgeColor = "#d97706";
    statusText = "ĐÃ TIẾP NHẬN HỒ SƠ";
    messageContent = `
      <p style="margin: 0 0 12px 0; font-size: 15px; color: #1e293b;">
        Xin chào <strong>${studentName}</strong>, hệ thống đã tiếp nhận thành công ảnh thẻ sinh viên 3x4 của bạn!
      </p>
      <p style="font-size: 13px; color: #475569; line-height: 1.6;">
        Hồ sơ đang được chuyển đến <strong>${schoolInfo.departmentName}</strong> để kiểm tra chất lượng và đưa vào danh sách in thẻ. Hệ thống sẽ tự động gửi email thông báo ngay khi thẻ của bạn được in xong.
      </p>
    `;
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${subject}</title>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 24px;">
      <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #1e3a8a, #2563eb); padding: 24px; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 18px; text-transform: uppercase; letter-spacing: 0.5px;">${schoolInfo.schoolName}</h2>
          <p style="margin: 4px 0 0 0; font-size: 13px; color: #93c5fd;">${schoolInfo.departmentName}</p>
        </div>

        <!-- Body -->
        <div style="padding: 24px;">
          <div style="text-align: right; margin-bottom: 12px;">
            <span style="background-color: ${badgeColor}15; color: ${badgeColor}; border: 1px solid ${badgeColor}40; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold;">
              ${statusText}
            </span>
          </div>

          ${messageContent}

          <!-- Info Box -->
          <div style="background-color: #f8fafc; border-radius: 12px; padding: 14px; margin-top: 20px; font-size: 12px; color: #475569; line-height: 1.6; border: 1px solid #e2e8f0;">
            <div style="font-weight: bold; color: #1e293b; margin-bottom: 6px;">Thông tin sinh viên:</div>
            <div>• Họ và tên: <strong>${studentName}</strong></div>
            <div>• Mã số sinh viên: <strong>${studentCode}</strong></div>
            ${className ? `<div>• Lớp: <strong>${className}</strong></div>` : ""}
            ${facultyName ? `<div>• Khoa: <strong>${facultyName}</strong></div>` : ""}
            ${campusName ? `<div>• Cơ sở: <strong>${campusName}</strong></div>` : ""}
          </div>

          <!-- Contact / Support Footer -->
          <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; line-height: 1.6;">
            <div style="font-weight: bold; color: #334155;">Bộ phận hỗ trợ người học:</div>
            <div>📞 Hotline: ${schoolInfo.hotline}</div>
            <div>✉️ Email: <a href="mailto:${schoolInfo.email}" style="color: #2563eb;">${schoolInfo.email}</a></div>
            <div>🌐 Cổng dịch vụ trực tuyến: <a href="https://dvnh.nsgpc.edu.vn" style="color: #2563eb;">https://dvnh.nsgpc.edu.vn</a></div>
          </div>
        </div>

        <!-- Bottom -->
        <div style="background-color: #0f172a; color: #94a3b8; padding: 14px; text-align: center; font-size: 11px;">
          © ${new Date().getFullYear()} ${schoolInfo.schoolName}. Email tự động từ Cổng Dịch Vụ Người Học.
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await sendEmail({
      to: email,
      subject,
      html,
    });
    console.log(`[Email] Đã gửi thông báo thẻ sinh viên tới ${email} (Status: ${status})`);
  } catch (err) {
    console.error(`[Email Error] Không thể gửi email tới ${email}:`, err);
  }
}

/**
 * Lấy thông tin trường học từ system setting
 */
async function getSchoolInfo() {
  let info = {
    schoolName: "TRƯỜNG CAO ĐẲNG BÁCH KHOA NAM SÀI GÒN",
    departmentName: "PHÒNG HỌC SINH SINH VIÊN",
  };
  try {
    const s = await prisma.systemSetting.findUnique({
      where: { key: "SCHOOL_INFO" },
    });
    if (s?.value) {
      info = { ...info, ...JSON.parse(s.value) };
    }
  } catch {}
  return info;
}

/**
 * Gửi email chứa mã OTP khôi phục mật khẩu tài khoản Quản trị / Cán bộ
 */
export async function sendAdminPasswordResetOtpEmail({
  toEmail,
  username,
  fullName,
  otpCode,
}: {
  toEmail: string;
  username: string;
  fullName: string;
  otpCode: string;
}): Promise<boolean> {
  try {
    const schoolInfo = await getSchoolInfo();
    const subject = `[DVNH] Mã OTP xác nhận khôi phục mật khẩu tài khoản: ${otpCode}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${subject}</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0f172a; margin: 0; padding: 24px;">
        <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);">
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #1e3a8a, #2563eb); padding: 28px 24px; text-align: center; color: #ffffff;">
            <h2 style="margin: 0; font-size: 16px; text-transform: uppercase; letter-spacing: 0.5px;">${schoolInfo.schoolName}</h2>
            <p style="margin: 4px 0 0 0; font-size: 13px; color: #bfdbfe;">Cổng Quản Trị Dịch Vụ Người Học</p>
          </div>

          <!-- Body -->
          <div style="padding: 28px 24px; text-align: center;">
            <h3 style="margin: 0 0 10px 0; font-size: 19px; color: #0f172a; font-weight: 800;">
              Khôi Phục Mật Khẩu Quản Trị
            </h3>
            <p style="margin: 0 0 20px 0; font-size: 13px; color: #475569; line-height: 1.6;">
              Xin chào <strong>${fullName}</strong> (Tài khoản: <strong style="color: #2563eb; font-family: monospace;">${username}</strong>),<br/>
              Bạn vừa gửi yêu cầu đặt lại mật khẩu đăng nhập vào Cổng Quản trị. Dưới đây là mã xác thực OTP của bạn:
            </p>

            <!-- OTP Box -->
            <div style="background-color: #f8fafc; border: 2px dashed #3b82f6; border-radius: 16px; padding: 18px 24px; margin: 20px auto; display: inline-block;">
              <span style="font-family: monospace, Consolas, sans-serif; font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #1d4ed8;">
                ${otpCode}
              </span>
            </div>

            <p style="margin: 12px 0 0 0; font-size: 12px; color: #dc2626; font-weight: bold;">
              ⏳ Mã OTP có hiệu lực trong vòng 10 phút. Tuyệt đối không chia sẻ mã này cho bất kỳ ai.
            </p>

            <p style="margin: 20px 0 0 0; font-size: 12px; color: #64748b; line-height: 1.5; border-top: 1px solid #f1f5f9; padding-top: 16px;">
              Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này hoặc liên hệ ngay với Quản trị viên hệ thống để bảo mật tài khoản.
            </p>
          </div>

          <!-- Footer -->
          <div style="background-color: #f8fafc; color: #64748b; padding: 16px; text-align: center; font-size: 11px; border-top: 1px solid #e2e8f0;">
            © ${new Date().getFullYear()} ${schoolInfo.schoolName}. Email tự động từ Cổng Dịch Vụ Người Học.
          </div>
        </div>
      </body>
      </html>
    `;

    const info = await sendEmail({
      to: toEmail,
      subject,
      html,
    });
    return !!info?.messageId;
  } catch (err) {
    console.error("[Email Error] Không thể gửi OTP khôi phục mật khẩu:", err);
    return false;
  }
}
