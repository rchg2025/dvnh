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
