import { NextRequest, NextResponse } from "next/server";
import { uploadFile } from "@/lib/storage";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const subfolder = (formData.get("subfolder") as "student_docs" | "issued_certs") || "student_docs";

    if (!file) {
      return NextResponse.json({ error: "Không tìm thấy file tải lên" }, { status: 400 });
    }

    // Giới hạn dung lượng file: tối đa 15MB
    const MAX_SIZE = 15 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "Dung lượng file tối đa là 15MB" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const result = await uploadFile(buffer, file.name, file.type, subfolder);

    return NextResponse.json({
      success: true,
      file: result,
    });
  } catch (error: any) {
    console.error("Lỗi API upload:", error);
    return NextResponse.json(
      { error: error.message || "Đã xảy ra lỗi khi tải lên file" },
      { status: 500 }
    );
  }
}
