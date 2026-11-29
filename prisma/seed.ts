import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import path from "path";
import fs from "fs";

function getClient(): PrismaClient {
  const dbPath = "file:" + path.resolve(__dirname, "../dev.db");
  const adapter = new PrismaLibSql({ url: dbPath });
  return new PrismaClient({ adapter });
}

const prisma = getClient();

async function main() {
  console.log("🌱 Bắt đầu nạp dữ liệu mẫu (Seeding)...");

  // 1. Khoa
  const facultiesData = [
    {
      code: "KHOA_CNTT",
      name: "Khoa Công nghệ Thông tin & Truyền thông",
      description: "Đào tạo Quản trị mạng máy tính, Lập trình ứng dụng, An toàn thông tin",
      email: "khoacntt@truong.edu.vn",
      phone: "028.3868.1001",
      office: "Phòng A201 - Cơ sở Phan Văn Trị"
    },
    {
      code: "KHOA_OTO",
      name: "Khoa Công nghệ Ô tô",
      description: "Đào tạo Kỹ thuật Công nghệ Ô tô, Điện - Điện tử Ô tô, Chẩn đoán bảo dưỡng",
      email: "khoaoto@truong.edu.vn",
      phone: "028.3868.1002",
      office: "Xưởng thực hành Ô tô - Cơ sở Phan Văn Trị"
    },
    {
      code: "KHOA_DLNH",
      name: "Khoa Du lịch - Khách sạn & Nhà hàng",
      description: "Đào tạo Nghiệp vụ Nhà hàng, Quản trị Khách sạn, Kỹ thuật chế biến món ăn",
      email: "khoadlnh@truong.edu.vn",
      phone: "028.3868.1003",
      office: "Phòng B102 - Cơ sở CMT8"
    },
    {
      code: "KHOA_TKDH",
      name: "Khoa Thiết kế Đồ họa & Mỹ thuật Đa phương tiện",
      description: "Đào tạo Thiết kế Đồ họa, Đa phương tiện, Kỹ xảo hình ảnh",
      email: "khoadohoa@truong.edu.vn",
      phone: "028.3868.1004",
      office: "Phòng C305 - Cơ sở CMT8"
    },
    {
      code: "KHOA_TT",
      name: "Khoa Thiết kế Thời trang & May mặc",
      description: "Đào tạo Thiết kế Thời trang, Kỹ thuật May và Hoàn tất sản phẩm",
      email: "khoathoithang@truong.edu.vn",
      phone: "028.3868.1005",
      office: "Phòng C202 - Cơ sở CMT8"
    }
  ];

  const facultyMap = new Map<string, string>();
  for (const f of facultiesData) {
    const record = await prisma.faculty.upsert({
      where: { code: f.code },
      update: f,
      create: f
    });
    facultyMap.set(f.code, record.id);
  }
  console.log(`✓ Đã tạo/cập nhật ${facultiesData.length} Khoa`);

  // 2. Lớp học & Ánh xạ khoa
  const classFacultyMap: Record<string, string> = {
    DH25A: "KHOA_TKDH",
    ML26A: "KHOA_TT",
    NH25A: "KHOA_DLNH",
    NH26A: "KHOA_DLNH",
    OTO25A: "KHOA_OTO",
    OTO26A: "KHOA_OTO",
    SD25A: "KHOA_TT",
    SD26A: "KHOA_TT",
    CNOT_K11: "KHOA_OTO",
    CNOT_K12: "KHOA_OTO",
    CNOT_K13: "KHOA_OTO",
    CNOT_K14: "KHOA_OTO",
    NVNH_K11: "KHOA_DLNH",
    NVNH_K12: "KHOA_DLNH",
    NVNH_K13: "KHOA_DLNH",
    NVNH_K14: "KHOA_DLNH",
    QTMMT_K11: "KHOA_CNTT",
    QTMMT_K12: "KHOA_CNTT"
  };

  const parsedData = JSON.parse(
    fs.readFileSync(path.join(__dirname, "students_parsed.json"), "utf8")
  );

  const classMap = new Map<string, string>();
  for (const [classCode, campus] of parsedData.classes as [string, string][]) {
    const facultyCode = classFacultyMap[classCode] || "KHOA_CNTT";
    const facultyId = facultyMap.get(facultyCode)!;

    const classRecord = await prisma.class.upsert({
      where: { code: classCode },
      update: {
        name: `Lớp ${classCode}`,
        campus,
        academicYear: classCode.includes("25") || classCode.includes("K12") ? "2024 - 2027" : "2025 - 2028",
        facultyId
      },
      create: {
        code: classCode,
        name: `Lớp ${classCode}`,
        campus,
        academicYear: classCode.includes("25") || classCode.includes("K12") ? "2024 - 2027" : "2025 - 2028",
        facultyId
      }
    });
    classMap.set(classCode, classRecord.id);
  }
  console.log(`✓ Đã tạo/cập nhật ${classMap.size} Lớp học`);

  // 3. Sinh viên
  let studentCount = 0;
  for (const s of parsedData.students) {
    const classId = classMap.get(s.className);
    if (!classId) continue;

    await prisma.student.upsert({
      where: { studentCode: s.studentCode },
      update: {
        lastName: s.lastName,
        firstName: s.firstName,
        fullName: s.fullName,
        gender: s.gender,
        dateOfBirth: s.dateOfBirth,
        status: s.status,
        note: s.note || null,
        classId
      },
      create: {
        studentCode: s.studentCode,
        lastName: s.lastName,
        firstName: s.firstName,
        fullName: s.fullName,
        gender: s.gender,
        dateOfBirth: s.dateOfBirth,
        status: s.status,
        note: s.note || null,
        classId
      }
    });
    studentCount++;
  }
  console.log(`✓ Đã nạp thành công ${studentCount} Sinh viên vào cơ sở dữ liệu`);

  // 4. Loại giấy xác nhận / chứng nhận
  const certificateTypesData = [
    {
      code: "GXN_VAYVON",
      name: "Giấy xác nhận vay vốn Ngân hàng Chính sách Xã hội",
      description: "Dùng để nộp Ngân hàng Chính sách Xã hội địa phương xin vay vốn học tập theo Quyết định số 157/2007/QĐ-TTg của Thủ tướng Chính phủ.",
      processingDays: 1,
      fee: 0,
      requiredDocs: JSON.stringify([
        "Mẫu giấy vay vốn Ngân hàng Chính sách (nếu địa phương có mẫu riêng)",
        "Ảnh chụp/bản scan Căn cước công dân (mặt trước & sau)"
      ]),
      templateNote: "Cấp theo mẫu số 01/TDSV ban hành kèm theo hướng dẫn của NHCSXH",
      order: 1
    },
    {
      code: "GXN_NVQS",
      name: "Giấy xác nhận tạm hoãn Nghĩa vụ Quân sự",
      description: "Dành cho nam sinh viên nộp cho Ban Chỉ huy Quân sự địa phương (xã/phường) để xin tạm hoãn gọi nhập ngũ trong thời gian theo học.",
      processingDays: 1,
      fee: 0,
      requiredDocs: JSON.stringify([
        "Giấy gọi khám hoặc Lệnh gọi NVQS (nếu có)",
        "Ảnh chụp/bản scan Căn cước công dân"
      ]),
      templateNote: "Cấp theo quy định tại Điều 41 Luật Nghĩa vụ Quân sự",
      order: 2
    },
    {
      code: "GXN_SV",
      name: "Giấy xác nhận đang là Sinh viên (HSSV)",
      description: "Xác nhận tư cách người học tại trường để bổ sung hồ sơ xin việc, xin thực tập, làm vé xe buýt tháng, thủ tục bảo hiểm hoặc giảm trừ gia cảnh.",
      processingDays: 1,
      fee: 0,
      requiredDocs: JSON.stringify([]),
      templateNote: "Có hiệu lực trong vòng 6 tháng kể từ ngày cấp",
      order: 3
    },
    {
      code: "GCN_TN_TAMTHOI",
      name: "Giấy chứng nhận tốt nghiệp tạm thời",
      description: "Cấp cho sinh viên đã hoàn thành chương trình đào tạo, đủ điều kiện tốt nghiệp và đang chờ cấp phát bằng chính thức.",
      processingDays: 2,
      fee: 0,
      requiredDocs: JSON.stringify([
        "Minh chứng đã hoàn thành học phí và trả sách thư viện",
        "Ảnh chụp thẻ HSSV hoặc CCCD"
      ]),
      templateNote: "Có giá trị sử dụng như bằng tốt nghiệp trong thời hạn chờ cấp bằng chính thức",
      order: 4
    },
    {
      code: "GXN_BANGDIEM",
      name: "Cấp Bảng điểm học tập (Bản chính có đóng dấu)",
      description: "Cấp bảng điểm quá trình đào tạo toàn khóa hoặc theo từng học kỳ phục vụ học tiếp, xin học bổng hoặc nộp nhà tuyển dụng.",
      processingDays: 2,
      fee: 20000,
      requiredDocs: JSON.stringify([
        "Ảnh chụp/bản scan biên lai nộp lệ phí cấp bảng điểm (nếu có)"
      ]),
      templateNote: "Bản sao có dấu đỏ của Phòng Đào tạo & Quản lý người học",
      order: 5
    },
    {
      code: "GXN_DIEM_RENLUYEN",
      name: "Giấy xác nhận Điểm rèn luyện",
      description: "Xác nhận điểm đánh giá rèn luyện các học kỳ phục vụ xét khen thưởng, học bổng doanh nghiệp hoặc chuyển trường.",
      processingDays: 1,
      fee: 0,
      requiredDocs: JSON.stringify([]),
      templateNote: "Căn cứ theo bảng tổng hợp điểm rèn luyện của Phòng Công tác SV",
      order: 6
    }
  ];

  const certTypeMap = new Map<string, string>();
  for (const ct of certificateTypesData) {
    const record = await prisma.certificateType.upsert({
      where: { code: ct.code },
      update: ct,
      create: ct
    });
    certTypeMap.set(ct.code, record.id);
  }
  console.log(`✓ Đã tạo/cập nhật ${certificateTypesData.length} Loại giấy xác nhận/chứng nhận`);

  // 5. Tài khoản quản trị
  await prisma.adminUser.upsert({
    where: { username: "admin" },
    update: {
      fullName: "Quản trị viên Hệ thống",
      role: "ADMIN",
      active: true
    },
    create: {
      username: "admin",
      passwordHash: "admin123@dvnh", // Plain text or hashed for demo simplicity
      fullName: "Quản trị viên Hệ thống",
      role: "ADMIN",
      active: true
    }
  });
  console.log("✓ Đã tạo tài khoản quản trị mặc định: admin / admin123@dvnh");

  // 6. Cấu hình hệ thống
  const settings = [
    {
      key: "SCHOOL_INFO",
      value: JSON.stringify({
        schoolName: "TRƯỜNG CAO ĐẲNG / HỆ THỐNG ĐÀO TẠO CÔNG NGHỆ",
        departmentName: "PHÒNG ĐÀO TẠO & CÔNG TÁC NGƯỜI HỌC",
        addressCampus1: "648/28 Cách Mạng Tháng Tám, Phường Nhiêu Lộc, TP. Hồ Chí Minh",
        addressCampus2: "235 Phan Văn Trị, Phường Bình Lợi Trung, TP. Hồ Chí Minh",
        hotline: "028.3868.9999 - 0909.123.456",
        email: "dichvunguoidung@truong.edu.vn",
        workingHours: "Thứ 2 - Thứ 6 (Sáng 07:30 - 11:30, Chiều 13:00 - 17:00)"
      }),
      description: "Thông tin đơn vị và liên hệ hiển thị trên web portal"
    },
    {
      key: "GOOGLE_DRIVE_CONFIG",
      value: JSON.stringify({
        enabled: false,
        folderId: "",
        serviceAccountEmail: "",
        sharedDriveName: "DichVuNguoiHoc_Uploads"
      }),
      description: "Cấu hình Google Team Drive để lưu trữ tài liệu minh chứng và kết quả"
    }
  ];

  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: s,
      create: s
    });
  }
  console.log("✓ Đã khởi tạo Cấu hình hệ thống");

  // 7. Tạo một số hồ sơ mẫu (Mới tiếp nhận, Đã duyệt có giấy tờ tải về, Bị từ chối)
  const sampleStudent1 = await prisma.student.findUnique({ where: { studentCode: "202500004" } });
  const sampleStudent2 = await prisma.student.findUnique({ where: { studentCode: "CNOT-2301" } });
  const sampleStudent3 = await prisma.student.findUnique({ where: { studentCode: "NVNH-2401" } });

  if (sampleStudent1 && certTypeMap.get("GXN_NVQS")) {
    await prisma.certificateRequest.upsert({
      where: { requestCode: "HS-202611-0001" },
      update: {},
      create: {
        requestCode: "HS-202611-0001",
        studentId: sampleStudent1.id,
        certificateTypeId: certTypeMap.get("GXN_NVQS")!,
        quantity: 2,
        purpose: "Nộp bổ sung hồ sơ tạm hoãn nghĩa vụ quân sự đợt 1 năm 2027",
        contactPhone: "0901234567",
        contactEmail: "nguyengiabao@gmail.com",
        note: "Em cần gấp trước thứ 5 ạ",
        status: "APPROVED",
        reviewerName: "Nguyễn Văn Quản Trị",
        reviewedAt: new Date(),
        adminFeedback: "Hồ sơ hợp lệ. Giấy xác nhận đã được duyệt và ký số điện tử. Sinh viên tải file đính kèm hoặc đến phòng A101 nhận bản cứng.",
        issuedCertificateUrl: "/sample-certificate.pdf",
        issuedCertificateName: "Giay_xac_nhan_NVQS_Nguyen_Gia_Bao.pdf",
        issuedAt: new Date()
      }
    });
  }

  if (sampleStudent2 && certTypeMap.get("GXN_VAYVON")) {
    await prisma.certificateRequest.upsert({
      where: { requestCode: "HS-202611-0002" },
      update: {},
      create: {
        requestCode: "HS-202611-0002",
        studentId: sampleStudent2.id,
        certificateTypeId: certTypeMap.get("GXN_VAYVON")!,
        quantity: 1,
        purpose: "Làm hồ sơ vay vốn Ngân hàng Chính sách Xã hội huyện Nhà Bè",
        contactPhone: "0912345678",
        contactEmail: "dophangiabao@gmail.com",
        note: "",
        status: "PENDING",
        attachedFiles: JSON.stringify([
          { name: "Don_vay_von_mau_01.pdf", url: "#", size: 524288, type: "application/pdf" }
        ])
      }
    });
  }

  if (sampleStudent3 && certTypeMap.get("GXN_BANGDIEM")) {
    await prisma.certificateRequest.upsert({
      where: { requestCode: "HS-202611-0003" },
      update: {},
      create: {
        requestCode: "HS-202611-0003",
        studentId: sampleStudent3.id,
        certificateTypeId: certTypeMap.get("GXN_BANGDIEM")!,
        quantity: 1,
        purpose: "Xin việc làm thêm tại Khách sạn New World",
        contactPhone: "0934567890",
        contactEmail: "nguyenminhanh@gmail.com",
        note: "Nhờ thầy cô cấp bản song ngữ nếu có",
        status: "PROCESSING",
        reviewerName: "Cán bộ Đào tạo",
        reviewedAt: new Date(),
        adminFeedback: "Đang in bảng điểm và chuyển Ban Giám hiệu ký duyệt."
      }
    });
  }

  console.log("✓ Đã tạo các hồ sơ mẫu để kiểm thử quy trình!");
  console.log("🎉 Hoàn tất quá trình nạp dữ liệu Seeding!");
}

main()
  .catch((e) => {
    console.error("Lỗi khi seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
