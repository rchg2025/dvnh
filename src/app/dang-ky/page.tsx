"use client";

import { useState, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import Link from "next/link";
import {
  Search,
  CheckCircle2,
  FileText,
  UserCheck,
  AlertCircle,
  UploadCloud,
  FileCheck2,
  Clock,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Copy,
  Calendar,
  Building2,
  Phone,
  Mail,
  HelpCircle,
  Trash2,
  ExternalLink,
} from "lucide-react";

interface StudentInfo {
  id: string;
  studentCode: string;
  fullName: string;
  lastName: string;
  firstName: string;
  gender: string;
  dateOfBirth: string;
  status: string;
  note?: string;
  className: string;
  classCode: string;
  campus?: string;
  academicYear?: string;
  facultyName: string;
  facultyCode: string;
}

interface CertificateType {
  id: string;
  code: string;
  name: string;
  description: string;
  processingDays: number;
  fee: number;
  requiredDocsList: string[];
  templateNote?: string;
}

interface UploadedDoc {
  name: string;
  url: string;
  driveFileId?: string;
  size: number;
  type: string;
  storageType?: string;
}

export default function DangKyPage() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Mã HSSV
  const [studentCodeInput, setStudentCodeInput] = useState("");
  const [isSearchingStudent, setIsSearchingStudent] = useState(false);
  const [studentError, setStudentError] = useState("");
  const [student, setStudent] = useState<StudentInfo | null>(null);

  // Step 2: Chọn Loại giấy
  const [certTypes, setCertTypes] = useState<CertificateType[]>([]);
  const [isLoadingCertTypes, setIsLoadingCertTypes] = useState(true);
  const [selectedCertTypeId, setSelectedCertTypeId] = useState<string>("");

  // Step 3: Chi tiết đơn & File đính kèm
  const [quantity, setQuantity] = useState(1);
  const [purpose, setPurpose] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [note, setNote] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<UploadedDoc[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // Step 4: Kết quả gửi đơn
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdRequestCode, setCreatedRequestCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Tải danh mục loại giấy
  useEffect(() => {
    async function loadCertTypes() {
      try {
        const res = await fetch("/api/certificate-types");
        const data = await res.json();
        if (data.success) {
          setCertTypes(data.certificateTypes);
          if (data.certificateTypes.length > 0) {
            setSelectedCertTypeId(data.certificateTypes[0].id);
          }
        }
      } catch (err) {
        console.error("Lỗi tải loại giấy:", err);
      } finally {
        setIsLoadingCertTypes(false);
      }
    }
    loadCertTypes();
  }, []);

  // Tìm kiếm sinh viên
  const handleSearchStudent = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = studentCodeInput.trim();
    if (!query) {
      setStudentError("Vui lòng nhập Mã HSSV");
      return;
    }

    setIsSearchingStudent(true);
    setStudentError("");
    setStudent(null);

    try {
      const res = await fetch(`/api/students/search?code=${encodeURIComponent(query)}`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setStudentError(data.error || "Không tìm thấy thông tin sinh viên!");
      } else {
        setStudent(data.student);
      }
    } catch {
      setStudentError("Lỗi kết nối tới máy chủ khi tìm kiếm. Vui lòng thử lại!");
    } finally {
      setIsSearchingStudent(false);
    }
  };

  // Upload file lên Google Team Drive / Storage
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadError("");

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      if (file.size > 15 * 1024 * 1024) {
        setUploadError(`File "${file.name}" vượt quá dung lượng 15MB.`);
        continue;
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("subfolder", "student_docs");

      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (data.success && data.file) {
          setAttachedFiles((prev) => [...prev, data.file]);
        } else {
          setUploadError(data.error || `Tải file "${file.name}" thất bại.`);
        }
      } catch {
        setUploadError(`Lỗi kết nối khi tải lên file "${file.name}".`);
      }
    }

    setIsUploading(false);
    // Reset file input
    e.target.value = "";
  };

  const removeFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const selectedCert = certTypes.find((c) => c.id === selectedCertTypeId);

  // Gửi hồ sơ đăng ký
  const handleSubmitRequest = async () => {
    if (!student || !selectedCertTypeId || !purpose.trim() || !contactPhone.trim()) {
      setSubmitError("Vui lòng kiểm tra và điền đầy đủ các thông tin bắt buộc (*)");
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentCode: student.studentCode,
          certificateTypeId: selectedCertTypeId,
          quantity,
          purpose,
          contactPhone,
          contactEmail,
          note,
          attachedFiles,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setSubmitError(data.error || "Gửi đăng ký thất bại. Vui lòng thử lại!");
      } else {
        setCreatedRequestCode(data.requestCode);
        setStep(4);
      }
    } catch {
      setSubmitError("Lỗi kết nối tới máy chủ khi tạo hồ sơ. Vui lòng thử lại!");
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-10 max-w-[1600px] mx-auto w-full">
        {/* Header Breadcrumb */}
        <div className="mb-6 sm:mb-8 text-center sm:text-left">
          <span className="text-xs font-bold text-blue-700 uppercase tracking-wider block mb-1">
            Dịch Vụ Hành Chính Công Trực Tuyến
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Đăng Ký Cấp Giấy Xác Nhận & Chứng Nhận
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-3xl">
            Học sinh - Sinh viên chỉ cần tra cứu Mã HSSV, chọn loại giấy tờ cần cấp và tải lên hồ sơ liên quan. Không cần đăng nhập tài khoản.
          </p>
        </div>

        {/* Stepper Wizard Indicator */}
        <div className="mb-6 sm:mb-8 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs">
          {/* Mobile progress view (< sm) */}
          <div className="sm:hidden space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5 text-blue-700">
                {step === 1 && <UserCheck className="w-4 h-4 text-blue-600" />}
                {step === 2 && <FileText className="w-4 h-4 text-blue-600" />}
                {step === 3 && <UploadCloud className="w-4 h-4 text-blue-600" />}
                {step === 4 && <FileCheck2 className="w-4 h-4 text-emerald-600" />}
                {step === 1 && "Bước 1: Tra cứu sinh viên"}
                {step === 2 && "Bước 2: Chọn loại giấy"}
                {step === 3 && "Bước 3: Điền & Nộp file"}
                {step === 4 && "Bước 4: Nhận mã hồ sơ"}
              </span>
              <span className="text-slate-400 font-mono text-[11px]">Bước {step}/4</span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  step === 4 ? "bg-emerald-600" : "bg-blue-600"
                }`}
                style={{ width: `${(step / 4) * 100}%` }}
              />
            </div>
          </div>

          {/* Desktop grid view (>= sm) */}
          <div className="hidden sm:grid grid-cols-4 gap-2 text-center text-xs sm:text-sm font-medium">
            <div
              className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-xl transition-all ${
                step === 1
                  ? "bg-blue-600 text-white font-semibold shadow-xs"
                  : step > 1
                  ? "text-emerald-700 bg-emerald-50"
                  : "text-slate-400"
              }`}
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">1. Tra Mã HSSV</span>
            </div>

            <div
              className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-xl transition-all ${
                step === 2
                  ? "bg-blue-600 text-white font-semibold shadow-xs"
                  : step > 2
                  ? "text-emerald-700 bg-emerald-50"
                  : "text-slate-400"
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span className="truncate">2. Chọn Loại Giấy</span>
            </div>

            <div
              className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-xl transition-all ${
                step === 3
                  ? "bg-blue-600 text-white font-semibold shadow-xs"
                  : step > 3
                  ? "text-emerald-700 bg-emerald-50"
                  : "text-slate-400"
              }`}
            >
              <UploadCloud className="w-4 h-4 shrink-0" />
              <span className="truncate">3. Điền & Nộp File</span>
            </div>

            <div
              className={`flex items-center justify-center gap-1.5 py-2 px-1 rounded-xl transition-all ${
                step === 4
                  ? "bg-emerald-600 text-white font-semibold shadow-xs"
                  : "text-slate-400"
              }`}
            >
              <FileCheck2 className="w-4 h-4 shrink-0" />
              <span className="truncate">4. Nhận Mã Hồ Sơ</span>
            </div>
          </div>
        </div>

        {/* ================= STEP 1: Tra cứu thông tin Sinh viên ================= */}
        {step === 1 && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Search className="w-5 h-5 text-blue-600" />
                Bước 1: Tra cứu thông tin Sinh viên
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Nhập Mã HSSV được cấp khi nhập học (Ví dụ: 202500004, 202500005, 202500007...)
              </p>
            </div>

            <form onSubmit={handleSearchStudent} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Nhập chính xác Mã HSSV của bạn..."
                  value={studentCodeInput}
                  onChange={(e) => setStudentCodeInput(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium text-base shadow-xs"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                disabled={isSearchingStudent}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50"
              >
                {isSearchingStudent ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Đang tra cứu...
                  </>
                ) : (
                  <>
                    <Search className="w-5 h-5" />
                    Tìm kiếm thông tin
                  </>
                )}
              </button>
            </form>

            {/* Quick sample chips */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-1">
              <span>Mã mẫu kiểm tra nhanh:</span>
              {["202500004", "202500005", "202500007", "202500008"].map((sampleCode) => (
                <button
                  key={sampleCode}
                  type="button"
                  onClick={() => {
                    setStudentCodeInput(sampleCode);
                    // Trigger search directly
                    setIsSearchingStudent(true);
                    setStudentError("");
                    setStudent(null);
                    fetch(`/api/students/search?code=${encodeURIComponent(sampleCode)}`)
                      .then((res) => res.json())
                      .then((data) => {
                        if (data.success && data.student) {
                          setStudent(data.student);
                        } else {
                          setStudentError(data.error || "Không tìm thấy sinh viên");
                        }
                      })
                      .catch(() => setStudentError("Lỗi kết nối"))
                      .finally(() => setIsSearchingStudent(false));
                  }}
                  className="px-2 py-1 rounded-md bg-slate-100 hover:bg-blue-100 hover:text-blue-700 font-mono font-medium transition-colors cursor-pointer"
                >
                  {sampleCode}
                </button>
              ))}
            </div>

            {studentError && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <div className="font-semibold">Không tìm thấy sinh viên!</div>
                  <div>{studentError}</div>
                  <div className="mt-1 text-xs text-rose-600">
                    Gợi ý: Kiểm tra lại ký tự hoa/thường hoặc liên hệ Văn phòng Đào tạo nếu bạn là tân sinh viên mới chuyển lớp.
                  </div>
                </div>
              </div>
            )}

            {/* Thông tin sinh viên tìm thấy */}
            {student && (
              <div className="rounded-2xl border-2 border-emerald-500/30 bg-emerald-50/40 p-5 sm:p-6 transition-all">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm mb-4">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Xác nhận danh tính Sinh viên hợp lệ
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="bg-white p-3.5 rounded-xl border border-emerald-100 shadow-2xs">
                    <span className="text-slate-500 text-xs block">Họ và tên:</span>
                    <span className="font-bold text-slate-900 text-base">{student.fullName}</span>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-emerald-100 shadow-2xs">
                    <span className="text-slate-500 text-xs block">Mã HSSV:</span>
                    <span className="font-bold text-blue-700 text-base">{student.studentCode}</span>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-emerald-100 shadow-2xs">
                    <span className="text-slate-500 text-xs block">Lớp học:</span>
                    <span className="font-semibold text-slate-900">{student.className}</span>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-emerald-100 shadow-2xs">
                    <span className="text-slate-500 text-xs block">Khoa trực thuộc:</span>
                    <span className="font-semibold text-slate-900">{student.facultyName}</span>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-emerald-100 shadow-2xs">
                    <span className="text-slate-500 text-xs block">Ngày sinh / Giới tính:</span>
                    <span className="font-semibold text-slate-900">
                      {student.dateOfBirth || "Chưa cập nhật"} - ({student.gender})
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-emerald-100 shadow-2xs">
                    <span className="text-slate-500 text-xs block">Cơ sở học tập:</span>
                    <span className="font-semibold text-slate-900">{student.campus || "Hệ thống cơ sở TP.HCM"}</span>
                  </div>
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => setStep(2)}
                    className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-2 shadow-sm transition-all hover:scale-[1.02]"
                  >
                    Xác nhận đúng thông tin & Tiếp tục
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= STEP 2: Chọn Loại giấy đăng ký ================= */}
        {step === 2 && student && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4 flex justify-between items-center flex-wrap gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  Bước 2: Chọn loại giấy xác nhận / chứng nhận
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Đang đăng ký cho sinh viên: <strong className="text-slate-800">{student.fullName}</strong> ({student.studentCode})
                </p>
              </div>
              <button
                onClick={() => setStep(1)}
                className="text-xs font-semibold text-slate-500 hover:text-blue-600 flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Chọn lại sinh viên
              </button>
            </div>

            {isLoadingCertTypes ? (
              <div className="py-12 text-center text-slate-500 flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <span>Đang tải danh mục các loại giấy...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {certTypes.map((cert) => {
                  const isSelected = selectedCertTypeId === cert.id;
                  return (
                    <div
                      key={cert.id}
                      onClick={() => setSelectedCertTypeId(cert.id)}
                      className={`p-4 sm:p-5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                        isSelected
                          ? "border-blue-600 bg-blue-50/50 shadow-sm"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                isSelected ? "border-blue-600 bg-blue-600 text-white" : "border-slate-400"
                              }`}
                            >
                              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white"></span>}
                            </span>
                            <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug">{cert.name}</h3>
                          </div>
                          <span className="shrink-0 px-2 py-0.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700">
                            {cert.fee === 0 ? "Miễn phí" : `${cert.fee.toLocaleString("vi-VN")} đ`}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 pl-6 leading-relaxed line-clamp-3">
                          {cert.description}
                        </p>
                      </div>

                      <div className="mt-4 pl-6 flex flex-col gap-1.5 text-xs text-slate-500 border-t border-slate-100/80 pt-2.5">
                        <span className="flex items-center gap-1 font-medium text-slate-700">
                          <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          Thời gian xử lý: {cert.processingDays} ngày làm việc
                        </span>
                        {cert.requiredDocsList && cert.requiredDocsList.length > 0 && (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-medium inline-block w-fit">
                            Yêu cầu nộp kèm: {cert.requiredDocsList.length} giấy tờ
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <button
                onClick={() => setStep(1)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5 text-sm"
              >
                <ArrowLeft className="w-4 h-4" /> Quay lại
              </button>

              <button
                disabled={!selectedCertTypeId}
                onClick={() => setStep(3)}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-2 shadow-sm transition-all hover:scale-[1.02] disabled:opacity-50 text-sm"
              >
                Tiếp tục điền thông tin
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 3: Điền thông tin & Upload giấy tờ minh chứng ================= */}
        {step === 3 && student && selectedCert && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-blue-600" />
                Bước 3: Chi tiết đơn & Tải lên tài liệu minh chứng
              </h2>
              <div className="mt-2 p-3 bg-blue-50/60 rounded-xl border border-blue-100 text-xs sm:text-sm text-blue-900 flex flex-wrap justify-between gap-2">
                <span>
                  Đăng ký: <strong>{selectedCert.name}</strong>
                </span>
                <span>
                  Thời hạn: <strong>{selectedCert.processingDays} ngày làm việc</strong>
                </span>
              </div>
            </div>

            {/* Thông tin bắt buộc */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Số lượng bản in <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-sm"
                />
                <span className="text-xs text-slate-400 mt-1 block">Tối đa 5 bản/lần đăng ký</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Số điện thoại nhận thông báo <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    placeholder="VD: 0901234567"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-sm"
                    required
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email cá nhân (nhận giấy xác nhận điện tử nếu có)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    placeholder="VD: sinhvien@gmail.com"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-sm"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Mục đích xin cấp giấy <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  placeholder="VD: Nộp bổ sung hồ sơ tạm hoãn NVQS năm 2027 / Vay vốn ngân hàng chính sách xã hội / Xin việc làm..."
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-sm"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Ghi chú thêm (nếu có)
                </label>
                <input
                  type="text"
                  placeholder="VD: Cần gấp trong tuần, xin bản song ngữ..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:outline-hidden text-sm"
                />
              </div>
            </div>

            {/* Giấy tờ yêu cầu kèm theo */}
            {selectedCert.requiredDocsList && selectedCert.requiredDocsList.length > 0 && (
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
                <div className="font-semibold text-xs uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-amber-700" />
                  Giấy tờ quy định yêu cầu kèm theo:
                </div>
                <ul className="list-disc pl-5 text-xs text-amber-800 space-y-1">
                  {selectedCert.requiredDocsList.map((doc, idx) => (
                    <li key={idx}>{doc}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* File Upload Section (Lưu vào Google Team Drive) */}
            <div className="space-y-3 pt-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Tải lên giấy tờ minh chứng (Tự động lưu vào Google Team Drive / Cloud Storage)
              </label>

              <div className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-2xl p-6 text-center bg-slate-50/50 hover:bg-blue-50/20 transition-colors">
                <input
                  type="file"
                  id="file-upload"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                  accept="image/*,.pdf,.doc,.docx"
                />
                <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                  <UploadCloud className="w-10 h-10 text-blue-600 mb-2" />
                  <span className="font-semibold text-sm text-slate-800">
                    Bấm để chọn file hoặc kéo thả tài liệu vào đây
                  </span>
                  <span className="text-xs text-slate-500 mt-1">
                    Hỗ trợ ảnh chụp CCCD, đơn mẫu (PDF, JPG, PNG, DOCX). Tối đa 15MB/file.
                  </span>
                </label>
              </div>

              {isUploading && (
                <div className="p-3 bg-blue-50 text-blue-700 text-xs rounded-xl flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang tải file lên Google Team Drive... Vui lòng chờ trong giây lát.
                </div>
              )}

              {uploadError && (
                <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  {uploadError}
                </div>
              )}

              {/* Danh sách file đã tải lên */}
              {attachedFiles.length > 0 && (
                <div className="space-y-2 mt-3">
                  <span className="text-xs font-bold text-slate-600 block">
                    Đã đính kèm ({attachedFiles.length} file):
                  </span>
                  <div className="space-y-1.5">
                    {attachedFiles.map((f, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 bg-slate-100 rounded-xl text-xs border border-slate-200"
                      >
                        <div className="flex items-center gap-2 truncate pr-2">
                          <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                          <span className="font-medium text-slate-800 truncate">{f.name}</span>
                          <span className="text-slate-400">
                            ({(f.size / 1024).toFixed(0)} KB)
                          </span>
                          {f.storageType === "GOOGLE_DRIVE" && (
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                              Google Drive
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {f.url && f.url !== "#" && (
                            <a
                              href={f.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 hover:text-blue-800 flex items-center gap-0.5"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => removeFile(idx)}
                            className="text-slate-400 hover:text-rose-600 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {submitError && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
                <div>{submitError}</div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5 text-sm"
              >
                <ArrowLeft className="w-4 h-4" /> Quay lại
              </button>

              <button
                type="button"
                disabled={isSubmitting || isUploading}
                onClick={handleSubmitRequest}
                className="px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-2 shadow-md shadow-blue-600/30 transition-all hover:scale-[1.02] disabled:opacity-50 text-sm"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Đang gửi đơn đăng ký...
                  </>
                ) : (
                  <>
                    <FileCheck2 className="w-5 h-5" />
                    Hoàn tất & Gửi đăng ký
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 4: Thông báo thành công & Mã tra cứu ================= */}
        {step === 4 && createdRequestCode && student && selectedCert && (
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xl text-center space-y-6">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">
                Gửi yêu cầu thành công
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
                Hồ Sơ Của Bạn Đã Được Tiếp Nhận!
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto mt-2">
                Hệ thống đã chuyển đơn tới Ban Đào tạo & Quản lý người học. Vui lòng lưu lại Mã hồ sơ dưới đây để theo dõi tiến độ xử lý và tải giấy khi hoàn thành.
              </p>
            </div>

            {/* Khung hiển thị Mã hồ sơ */}
            <div className="max-w-md mx-auto bg-slate-900 text-white p-6 rounded-2xl shadow-inner relative group">
              <span className="text-xs text-slate-400 uppercase tracking-widest block font-semibold mb-1">
                MÃ HỒ SƠ TRA CỨU
              </span>
              <div className="text-2xl sm:text-3xl font-mono font-extrabold text-amber-400 tracking-wider">
                {createdRequestCode}
              </div>
              <button
                onClick={() => copyToClipboard(createdRequestCode)}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded-lg text-slate-200 transition-colors border border-slate-700"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedCode ? "Đã sao chép mã!" : "Sao chép mã hồ sơ"}
              </button>
            </div>

            {/* Chi tiết đơn tóm tắt */}
            <div className="max-w-md mx-auto bg-slate-50 rounded-2xl p-4 border border-slate-200 text-left text-xs sm:text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Người đăng ký:</span>
                <span className="font-bold text-slate-900">{student.fullName} ({student.studentCode})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Loại giấy:</span>
                <span className="font-semibold text-slate-900">{selectedCert.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số lượng:</span>
                <span className="font-semibold text-slate-900">{quantity} bản</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dự kiến hoàn thành:</span>
                <span className="font-semibold text-blue-700">
                  {selectedCert.processingDays} ngày làm việc
                </span>
              </div>
            </div>

            {/* Các nút hành động */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link
                href={`/tra-cuu?code=${encodeURIComponent(createdRequestCode)}`}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <Search className="w-4 h-4" />
                Đến trang tra cứu tiến độ ngay
              </Link>
              <button
                onClick={() => {
                  setStep(1);
                  setStudent(null);
                  setStudentCodeInput("");
                  setPurpose("");
                  setAttachedFiles([]);
                  setCreatedRequestCode(null);
                }}
                className="px-6 py-3 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold transition-colors"
              >
                Đăng ký thêm giấy tờ khác
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
