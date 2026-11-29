import { prisma } from "@/lib/db";

export interface GeminiConfig {
  apiKey: string;
  preferredModel?: string;
  autoFallback?: boolean;
}

// Danh sách các model Gemini mới nhất theo thứ tự ưu tiên (Tự động fallback nếu một model bị quá tải hoặc thay đổi)
export const GEMINI_MODELS = [
  { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash (Mới nhất, siêu nhanh)" },
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash (Thế hệ mới, độ chính xác cao)" },
  { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash (Cực kỳ ổn định)" },
  { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro (Xử lý chi tiết chuyên sâu)" },
];

/**
 * Lấy cấu hình Gemini API từ Database (SystemSetting) hoặc biến môi trường
 */
export async function getGeminiConfig(): Promise<GeminiConfig> {
  let apiKey = process.env.GEMINI_API_KEY || "";
  let preferredModel = "gemini-2.5-flash";
  let autoFallback = true;

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "GEMINI_CONFIG" },
    });

    if (setting?.value) {
      const parsed = JSON.parse(setting.value);
      if (parsed.apiKey) apiKey = parsed.apiKey.trim();
      if (parsed.preferredModel) preferredModel = parsed.preferredModel;
      if (typeof parsed.autoFallback === "boolean") autoFallback = parsed.autoFallback;
    }
  } catch (err) {
    console.error("Lỗi đọc cấu hình Gemini từ database:", err);
  }

  return { apiKey, preferredModel, autoFallback };
}

/**
 * Kiểm tra kết nối tới Gemini API
 */
export async function testGeminiConnection(customConfig?: Partial<GeminiConfig>): Promise<{
  success: boolean;
  message: string;
  activeModel?: string;
  availableModels?: string[];
}> {
  const config = customConfig
    ? { ...(await getGeminiConfig()), ...customConfig }
    : await getGeminiConfig();

  if (!config.apiKey) {
    return {
      success: false,
      message: "Chưa cấu hình Gemini API Key. Vui lòng nhập API Key từ Google AI Studio.",
    };
  }

  try {
    // 1. Kiểm tra danh sách models được hỗ trợ bởi API Key này
    const listRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${config.apiKey}`
    );

    if (!listRes.ok) {
      const errData = await listRes.json().catch(() => ({}));
      const errMsg = errData.error?.message || `Mã lỗi HTTP ${listRes.status}`;
      return {
        success: false,
        message: `API Key không hợp lệ hoặc bị từ chối: ${errMsg}`,
      };
    }

    const listData = await listRes.json();
    const availableModelNames: string[] = (listData.models || []).map((m: any) =>
      m.name?.replace("models/", "")
    );

    // 2. Thử gọi ping một truy vấn đơn giản với cơ chế tự động thử model khả dụng
    const testModels = [
      config.preferredModel || "gemini-2.5-flash",
      "gemini-2.0-flash",
      "gemini-1.5-flash",
    ].filter(Boolean);

    let workingModel = "";
    let lastError = "";

    for (const modelId of testModels) {
      try {
        const pingRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${config.apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: "Ping" }] }],
              generationConfig: { maxOutputTokens: 5 },
            }),
          }
        );

        if (pingRes.ok) {
          workingModel = modelId;
          break;
        } else {
          const pingErr = await pingRes.json().catch(() => ({}));
          lastError = pingErr.error?.message || `HTTP ${pingRes.status}`;
        }
      } catch (err: any) {
        lastError = err.message || "Lỗi kết nối";
      }
    }

    if (!workingModel) {
      return {
        success: false,
        message: `API Key hợp lệ nhưng không thể tạo phản hồi từ các model: ${lastError}`,
      };
    }

    return {
      success: true,
      message: `Kết nối thành công tới Gemini AI! Model hoạt động tối ưu: ${workingModel}`,
      activeModel: workingModel,
      availableModels: availableModelNames.slice(0, 10),
    };
  } catch (error: any) {
    return {
      success: false,
      message: `Không thể kết nối tới Google AI Studio: ${error.message || "Kiểm tra mạng máy chủ"}`,
    };
  }
}

/**
 * Gọi Gemini AI với cơ chế tự động chuyển đổi sang model mới nhất nếu model chính bị lỗi hoặc quá tải
 */
export async function generateContentWithFallback({
  prompt,
  imageBase64,
  mimeType = "image/jpeg",
}: {
  prompt: string;
  imageBase64?: string;
  mimeType?: string;
}): Promise<{
  success: boolean;
  text?: string;
  modelUsed?: string;
  error?: string;
}> {
  const config = await getGeminiConfig();
  if (!config.apiKey) {
    return { success: false, error: "Chưa cấu hình Gemini API Key trong hệ thống" };
  }

  // Danh sách fallback tự động
  const modelQueue = [
    config.preferredModel || "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-1.5-flash",
    "gemini-1.5-pro",
  ];

  // Khử trùng lặp
  const uniqueModels = Array.from(new Set(modelQueue));

  const parts: any[] = [{ text: prompt }];
  if (imageBase64) {
    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    parts.push({
      inlineData: {
        data: cleanBase64,
        mimeType,
      },
    });
  }

  let lastError = "";

  for (const modelId of uniqueModels) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${config.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts }],
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const candidateText =
          data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        return {
          success: true,
          text: candidateText,
          modelUsed: modelId,
        };
      } else {
        const errJson = await res.json().catch(() => ({}));
        lastError = errJson.error?.message || `HTTP ${res.status}`;
        console.warn(`[Gemini Fallback] Model ${modelId} thất bại: ${lastError}. Đang thử model tiếp theo...`);
      }
    } catch (err: any) {
      lastError = err.message || "Lỗi mạng";
      console.warn(`[Gemini Fallback] Lỗi gọi model ${modelId}:`, err);
    }
  }

  return {
    success: false,
    error: `Tất cả các model Gemini đều không phản hồi: ${lastError}`,
  };
}
