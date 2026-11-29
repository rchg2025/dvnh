import { prisma } from "@/lib/db";

export interface GeminiConfig {
  apiKey: string;
  preferredModel?: string;
  autoFallback?: boolean;
}

// Danh sách các model Gemini thế hệ mới (3.x, 4.x và các phiên bản tối ưu tốc độ)
export const GEMINI_MODELS = [
  { id: "auto", name: "⚡ Tự động nhận diện & luân chuyển model mới nhất (Khuyên dùng)" },
  { id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash Lite (Phản hồi siêu tốc, ổn định Free Tier)" },
  { id: "gemini-3.5-flash", name: "Gemini 3.5 Flash (Tốc độ cao, suy luận chính xác)" },
  { id: "gemini-3.1-flash-lite", name: "Gemini 3.1 Flash Lite (Bền bỉ, tải nhanh)" },
  { id: "gemini-3-flash-preview", name: "Gemini 3.0 Flash Preview" },
  { id: "gemini-3.8-flash", name: "Gemini 3.8 Flash (Thế hệ 3.8 mới nhất)" },
  { id: "gemini-4-neon", name: "Gemini 4.0 Neon (Thế hệ 4.0 tiên tiến)" },
  { id: "gemini-flash-latest", name: "Gemini Flash Latest (Luôn cập nhật bản mới từ Google)" },
  { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash" },
];

/**
 * Lấy cấu hình Gemini API từ Database (SystemSetting) hoặc biến môi trường
 */
export async function getGeminiConfig(): Promise<GeminiConfig> {
  let apiKey = process.env.GEMINI_API_KEY || "";
  let preferredModel = "auto";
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
 * Tự động truy vấn danh sách model được cấp quyền từ chính API Key (ModelService.ListModels)
 */
export async function fetchSupportedModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
      { cache: "no-store", signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return [];

    const data = await res.json();
    const models: string[] = [];

    for (const m of data.models || []) {
      const name = (m.name || "").replace(/^models\//, "");
      const methods: string[] = m.supportedGenerationMethods || [];
      if (methods.includes("generateContent")) {
        models.push(name);
      }
    }
    return models;
  } catch (err) {
    console.warn("Không thể lấy danh sách models từ Google AI Studio:", err);
    return [];
  }
}

/**
 * Sắp xếp danh sách model theo thứ tự ưu tiên tối ưu nhất cho Free Tier và tốc độ
 */
export function buildPrioritizedModelList(
  availableModels: string[],
  preferredModel?: string
): string[] {
  // Danh sách ưu tiên theo thứ tự: Flash-lite > Flash > Latest > Pro
  const defaultPriority = [
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash",
    "gemini-3-flash-preview",
    "gemini-flash-latest",
    "gemini-3.8-flash",
    "gemini-4-neon",
    "gemini-4-carbon",
    "gemini-4-argon",
    "gemini-3.1-pro-preview",
    "gemini-pro-latest",
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-1.5-flash",
  ];

  const result: string[] = [];

  // 1. Nếu người dùng chọn model cụ thể (khác "auto"), đặt lên đầu tiên
  if (preferredModel && preferredModel !== "auto") {
    result.push(preferredModel);
  }

  // 2. Tiếp theo là các model ưu tiên có trong danh sách khả dụng
  if (availableModels.length > 0) {
    for (const p of defaultPriority) {
      if (availableModels.includes(p) && !result.includes(p)) {
        result.push(p);
      }
    }
    // 3. Các model còn lại trong availableModels
    for (const m of availableModels) {
      if (!result.includes(m)) {
        result.push(m);
      }
    }
  } else {
    // Nếu không lấy được list, dùng fallback list mặc định
    for (const p of defaultPriority) {
      if (!result.includes(p)) {
        result.push(p);
      }
    }
  }

  return result;
}

/**
 * Kiểm tra kết nối tới Gemini API và tự động nhận diện model mới nhất đang hoạt động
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
    // 1. Tự động truy vấn danh sách models hỗ trợ từ API Key
    const liveSupportedModels = await fetchSupportedModels(config.apiKey);

    // 2. Xây dựng hàng đợi model để kiểm tra
    const candidateModels = buildPrioritizedModelList(
      liveSupportedModels,
      config.preferredModel
    );

    let workingModel = "";
    let lastError = "";

    // 3. Ping thử các model để tìm model hoạt động nhanh và chính xác nhất
    for (const modelId of candidateModels.slice(0, 10)) {
      try {
        const pingRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${config.apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: "Hello" }] }],
              generationConfig: { maxOutputTokens: 5 },
            }),
            signal: AbortSignal.timeout(6000), // Timeout 6 giây mỗi model
          }
        );

        if (pingRes.ok) {
          workingModel = modelId;
          break;
        } else {
          const pingErr = await pingRes.json().catch(() => ({}));
          lastError = pingErr.error?.message || `HTTP ${pingRes.status}`;
          // Tiếp tục thử model kế tiếp
        }
      } catch (err: any) {
        lastError = err.message || "Timeout / Lỗi mạng";
      }
    }

    if (!workingModel) {
      if (
        lastError.toLowerCase().includes("free tier is not available") ||
        lastError.toLowerCase().includes("billing")
      ) {
        return {
          success: false,
          message:
            "Dự án Google Cloud hiện tại chưa mở gói Miễn phí (Free Tier) hoặc yêu cầu Billing. " +
            "👉 Cách lấy Key Free 100%: Truy cập https://aistudio.google.com/apikey > Nhấn 'Create API key' > Chọn 'Create API key in new project' để được cấp quota vĩnh viễn không cần thẻ.",
        };
      }

      return {
        success: false,
        message: `API Key hợp lệ nhưng chưa kích hoạt được phản hồi: ${lastError}`,
      };
    }

    return {
      success: true,
      message: `Kết nối Google Gemini AI thành công! Hệ thống tự động nhận diện model hoạt động tối ưu: ${workingModel}`,
      activeModel: workingModel,
      availableModels: liveSupportedModels.slice(0, 10),
    };
  } catch (error: any) {
    return {
      success: false,
      message: `Lỗi kết nối tới máy chủ Google AI Studio: ${error.message || "Kiểm tra mạng máy chủ"}`,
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

  // 1. Lấy danh sách models hỗ trợ trực tiếp từ API key
  const liveSupportedModels = await fetchSupportedModels(config.apiKey);

  // 2. Tạo hàng đợi model theo thứ tự ưu tiên
  const modelQueue = buildPrioritizedModelList(
    liveSupportedModels,
    config.preferredModel
  );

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

  // 3. Luân chuyển thử các model
  for (const modelId of modelQueue.slice(0, 8)) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${config.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts }],
          }),
          signal: AbortSignal.timeout(12000), // Timeout 12s cho mỗi truy vấn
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
        console.warn(`[Gemini Fallback] Model ${modelId} trả về lỗi: ${lastError}. Đang tự động chuyển model tiếp theo...`);
      }
    } catch (err: any) {
      lastError = err.message || "Timeout / Lỗi mạng";
      console.warn(`[Gemini Fallback] Model ${modelId} lỗi mạng: ${lastError}. Đang thử tiếp...`);
    }
  }

  return {
    success: false,
    error: `Tất cả các model Gemini đều không phản hồi: ${lastError}`,
  };
}
