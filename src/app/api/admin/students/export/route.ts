import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";
import * as XLSX from "xlsx";

export async function GET(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const classId = searchParams.get("classId");
    const facultyId = searchParams.get("facultyId");
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();

    const where: any = {};
    if (classId && classId !== "ALL") {
      where.classId = classId;
    } else if (facultyId && facultyId !== "ALL") {
      where.class = { facultyId: facultyId };
    }
    if (status && status !== "ALL") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { studentCode: { contains: search } },
        { fullName: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } },
      ];
    }

    // Lấy toàn bộ sinh viên khớp điều kiện lọc
    const students = await prisma.student.findMany({
      where,
      orderBy: [
        { class: { code: "asc" } },
        { studentCode: "asc" },
      ],
      include: {
        class: {
          include: { faculty: true },
        },
      },
    });

    // Định dạng dữ liệu cho Excel
    const rows = students.map((s, idx) => ({
      "STT": idx + 1,
      "Mã HSSV": s.studentCode,
      "Họ và tên": s.fullName,
      "Giới tính": s.gender || "Nam",
      "Ngày sinh": s.dateOfBirth || "",
      "Số CCCD": s.citizenId || "",
      "Số điện thoại": s.phone || "",
      "Email": s.email || "",
      "Mã Lớp": s.class?.code || "",
      "Tên Lớp": s.class?.name || "",
      "Khoa": s.class?.faculty?.name || "",
      "Cơ sở đào tạo": s.class?.campus || "",
      "Niên khóa": s.class?.academicYear || "",
      "Địa chỉ": s.address || "",
      "Trạng thái": s.status || "Đang học",
      "Ghi chú": s.note || "",
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);

    // Canh chỉnh độ rộng cột
    worksheet["!cols"] = [
      { wch: 6 },  // STT
      { wch: 14 }, // Mã HSSV
      { wch: 25 }, // Họ và tên
      { wch: 10 }, // Giới tính
      { wch: 14 }, // Ngày sinh
      { wch: 16 }, // Số CCCD
      { wch: 14 }, // Số điện thoại
      { wch: 25 }, // Email
      { wch: 15 }, // Mã Lớp
      { wch: 25 }, // Tên Lớp
      { wch: 25 }, // Khoa
      { wch: 30 }, // Cơ sở
      { wch: 15 }, // Niên khóa
      { wch: 30 }, // Địa chỉ
      { wch: 12 }, // Trạng thái
      { wch: 20 }, // Ghi chú
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "DanhSachHSSV");

    const buf = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
    const filename = `Danh_Sach_Sinh_Vien_${dateStr}.xlsx`;

    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    });
  } catch (error: any) {
    console.error("Lỗi xuất Excel sinh viên:", error);
    return NextResponse.json({ error: "Lỗi hệ thống khi xuất danh sách Excel" }, { status: 500 });
  }
}
