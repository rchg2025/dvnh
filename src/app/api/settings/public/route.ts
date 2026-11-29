import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "SCHOOL_INFO" },
    });

    let schoolInfo = null;
    if (setting?.value) {
      try {
        schoolInfo = JSON.parse(setting.value);
      } catch {}
    }

    return NextResponse.json({
      success: true,
      schoolInfo: schoolInfo || {
        schoolName: "TRƯỜNG CAO ĐẲNG BÁCH KHOA NAM SÀI GÒN",
        departmentName: "PHÒNG HỌC SINH SINH VIÊN",
        addressCampus1: "47 Cao Lỗ, Phường Chánh Hưng, TP.HCM",
        addressCampus2: "89-91 Bùi Minh Trực, Phường Bình Đông, TP.HCM",
        addressCampus3: "1022 Tạ Quang Bửu, Phường Bình Đông, TP.HCM",
        hotline: "028.3868.9999 - 0909.123.456",
        email: "hssv@nsgpc.edu.vn",
        workingHours: "Thứ 2 - Thứ 6 (Sáng 07:30 - 11:30, Chiều 13:00 - 17:00)",
      },
    });
  } catch (error) {
    console.error("Lỗi lấy thông tin đơn vị công khai:", error);
    return NextResponse.json({
      success: true,
      schoolInfo: {
        schoolName: "TRƯỜNG CAO ĐẲNG BÁCH KHOA NAM SÀI GÒN",
        departmentName: "PHÒNG HỌC SINH SINH VIÊN",
        addressCampus1: "47 Cao Lỗ, Phường Chánh Hưng, TP.HCM",
        addressCampus2: "89-91 Bùi Minh Trực, Phường Bình Đông, TP.HCM",
        addressCampus3: "1022 Tạ Quang Bửu, Phường Bình Đông, TP.HCM",
        hotline: "028.3868.9999 - 0909.123.456",
        email: "hssv@nsgpc.edu.vn",
        workingHours: "Thứ 2 - Thứ 6 (Sáng 07:30 - 11:30, Chiều 13:00 - 17:00)",
      },
    });
  }
}
