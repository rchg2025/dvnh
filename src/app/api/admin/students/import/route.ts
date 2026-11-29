import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAuthenticated } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const authed = await isAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }

    const body = await req.json();
    const { students, defaultClassId } = body;

    if (!Array.isArray(students) || students.length === 0) {
      return NextResponse.json(
        { error: "Danh sách sinh viên tải lên không hợp lệ hoặc đang trống" },
        { status: 400 }
      );
    }

    // Tải trước danh sách các lớp và khoa hiện có trong DB để ánh xạ nhanh
    const [allClasses, allFaculties] = await Promise.all([
      prisma.class.findMany(),
      prisma.faculty.findMany(),
    ]);

    const classByCode = new Map<string, string>();
    const classNameMap = new Map<string, string>();
    for (const c of allClasses) {
      classByCode.set(c.code.trim().toUpperCase(), c.id);
      classNameMap.set(c.name.trim().toLowerCase(), c.id);
    }

    const facultyByCode = new Map<string, string>();
    const facultyByName = new Map<string, string>();
    for (const f of allFaculties) {
      facultyByCode.set(f.code.trim().toUpperCase(), f.id);
      facultyByName.set(f.name.trim().toLowerCase(), f.id);
    }

    const defaultFacultyId = allFaculties[0]?.id;

    let createdCount = 0;
    let updatedCount = 0;
    const errors: Array<{ row: number; studentCode?: string; message: string }> = [];

    for (let i = 0; i < students.length; i++) {
      const item = students[i];
      const rowIndex = i + 2; // Dòng Excel (bắt đầu từ 2 do dòng 1 là tiêu đề)

      const studentCode = String(
        item.studentCode || item["Mã HSSV"] || item["Mã SV"] || item["MSSV"] || ""
      ).trim();
      const fullName = String(
        item.fullName || item["Họ và tên"] || item["Họ tên"] || ""
      ).trim();

      if (!studentCode || !fullName) {
        errors.push({
          row: rowIndex,
          studentCode,
          message: "Thiếu Mã HSSV hoặc Họ và tên sinh viên",
        });
        continue;
      }

      // Xác định ClassId
      let resolvedClassId = defaultClassId || "";
      const classInput = String(
        item.classCode || item["Mã Lớp"] || item.className || item["Tên Lớp"] || item["Lớp"] || ""
      ).trim();

      if (classInput) {
        const upper = classInput.toUpperCase();
        const lower = classInput.toLowerCase();
        if (classByCode.has(upper)) {
          resolvedClassId = classByCode.get(upper)!;
        } else if (classNameMap.has(lower)) {
          resolvedClassId = classNameMap.get(lower)!;
        } else {
          // Chưa có lớp -> Tự động tạo lớp mới
          let targetFacultyId: string | undefined = defaultFacultyId;
          const facultyInput = String(item.faculty || item["Khoa"] || item["Tên Khoa"] || "").trim();
          if (facultyInput) {
            if (facultyByCode.has(facultyInput.toUpperCase())) {
              targetFacultyId = facultyByCode.get(facultyInput.toUpperCase());
            } else if (facultyByName.has(facultyInput.toLowerCase())) {
              targetFacultyId = facultyByName.get(facultyInput.toLowerCase());
            }
          }

          if (targetFacultyId) {
            try {
              const newClass = await prisma.class.create({
                data: {
                  code: classInput.toUpperCase(),
                  name: classInput,
                  facultyId: targetFacultyId,
                  campus: String(item.campus || item["Cơ sở đào tạo"] || "Cơ sở chính TP.HCM").trim(),
                  academicYear: String(item.academicYear || item["Niên khóa"] || "2024 - 2027").trim(),
                },
              });
              resolvedClassId = newClass.id;
              classByCode.set(newClass.code.toUpperCase(), newClass.id);
              classNameMap.set(newClass.name.toLowerCase(), newClass.id);
            } catch {
              // Bỏ qua lỗi tạo lớp
            }
          }
        }
      }

      if (!resolvedClassId) {
        // Nếu vẫn không có lớp, lấy lớp đầu tiên của hệ thống nếu có
        if (allClasses.length > 0) {
          resolvedClassId = allClasses[0].id;
        } else {
          errors.push({
            row: rowIndex,
            studentCode,
            message: "Không tìm thấy Lớp học phù hợp và hệ thống chưa có lớp mặc định",
          });
          continue;
        }
      }

      const gender = String(item.gender || item["Giới tính"] || "Nam").trim();
      const dateOfBirth = String(item.dateOfBirth || item["Ngày sinh"] || "").trim();
      const citizenId = String(item.citizenId || item["Số CCCD"] || item["CCCD"] || "").trim() || null;
      const phone = String(item.phone || item["Số điện thoại"] || item["SĐT"] || "").trim() || null;
      const email = String(item.email || item["Email"] || "").trim() || null;
      const address = String(item.address || item["Địa chỉ"] || "").trim() || null;
      const status = String(item.status || item["Trạng thái"] || "Đang học").trim();
      const note = String(item.note || item["Ghi chú"] || "").trim() || null;

      try {
        const existing = await prisma.student.findUnique({
          where: { studentCode },
        });

        if (existing) {
          await prisma.student.update({
            where: { id: existing.id },
            data: {
              fullName,
              gender,
              dateOfBirth: dateOfBirth || existing.dateOfBirth,
              citizenId: citizenId || existing.citizenId,
              phone: phone || existing.phone,
              email: email || existing.email,
              address: address || existing.address,
              status: status || existing.status,
              note: note || existing.note,
              classId: resolvedClassId,
            },
          });
          updatedCount++;
        } else {
          await prisma.student.create({
            data: {
              studentCode,
              fullName,
              lastName: "",
              firstName: "",
              gender,
              dateOfBirth,
              citizenId,
              phone,
              email,
              address,
              status,
              note,
              classId: resolvedClassId,
            },
          });
          createdCount++;
        }
      } catch (err: any) {
        errors.push({
          row: rowIndex,
          studentCode,
          message: err.message || "Lỗi lưu dữ liệu",
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Nhập dữ liệu thành công! Đã thêm mới: ${createdCount}, Cập nhật: ${updatedCount} sinh viên.`,
      stats: {
        total: students.length,
        created: createdCount,
        updated: updatedCount,
        failed: errors.length,
      },
      errors,
    });
  } catch (error: any) {
    console.error("Lỗi import sinh viên:", error);
    return NextResponse.json(
      { error: "Lỗi hệ thống khi nhập danh sách sinh viên: " + error.message },
      { status: 500 }
    );
  }
}
