"use client";

import { useState, useEffect } from "react";
import {
  Users,
  Search,
  Plus,
  Edit,
  Trash2,
  GraduationCap,
  Building2,
  FileText,
  Loader2,
  X,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  Calendar,
  Download,
  Upload,
  FileSpreadsheet,
  CheckSquare,
  Square,
  RotateCw,
} from "lucide-react";
import * as XLSX from "xlsx";

interface Student {
  id: string;
  studentCode: string;
  fullName: string;
  lastName: string;
  firstName: string;
  gender: string;
  dateOfBirth: string;
  citizenId?: string;
  email?: string;
  phone?: string;
  address?: string;
  status: string;
  note?: string;
  classId: string;
  class: {
    id: string;
    code: string;
    name: string;
    faculty: {
      id: string;
      name: string;
    };
  };
  _count?: {
    certificateRequests: number;
  };
}

export default function StudentManagementPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [faculties, setFaculties] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedFacultyId, setSelectedFacultyId] = useState("ALL");
  const [selectedClassId, setSelectedClassId] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Bulk Selection & Delete
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);

  // Modal Add / Edit
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [modalFacultyId, setModalFacultyId] = useState("");
  const [formData, setFormData] = useState({
    studentCode: "",
    fullName: "",
    gender: "Nam",
    dateOfBirth: "",
    classId: "",
    status: "Đang học",
    phone: "",
    email: "",
    citizenId: "",
    address: "",
    note: "",
  });
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");

  // Modal Import Excel
  const [isOpenImportModal, setIsOpenImportModal] = useState(false);
  const [importRows, setImportRows] = useState<any[]>([]);
  const [importFileName, setImportFileName] = useState("");
  const [importDefaultClassId, setImportDefaultClassId] = useState("");
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState("");
  const [importSuccess, setImportSuccess] = useState("");

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append("search", search.trim());
      if (selectedFacultyId !== "ALL") params.append("facultyId", selectedFacultyId);
      if (selectedClassId !== "ALL") params.append("classId", selectedClassId);
      params.append("page", String(page));
      params.append("limit", "25");

      const res = await fetch(`/api/admin/students?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setStudents(data.students || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotalCount(data.pagination?.total || 0);
        // Bỏ chọn các id không còn trên trang
        setSelectedIds([]);
      }
    } catch (err) {
      console.error("Lỗi tải sinh viên:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [selectedFacultyId, selectedClassId, page]);

  useEffect(() => {
    async function loadMetadata() {
      try {
        const [resClasses, resFaculties] = await Promise.all([
          fetch("/api/admin/classes"),
          fetch("/api/admin/faculties"),
        ]);
        const dataClasses = await resClasses.json();
        const dataFaculties = await resFaculties.json();

        if (dataClasses.success) setClasses(dataClasses.classes || []);
        if (dataFaculties.success) setFaculties(dataFaculties.faculties || []);
      } catch (err) {
        console.error("Lỗi tải metadata:", err);
      }
    }
    loadMetadata();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchStudents();
  };

  // Selection Checkbox Logic
  const isAllSelected =
    students.length > 0 && students.every((s) => selectedIds.includes(s.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(students.map((s) => s.id));
    }
  };

  const toggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Bulk Delete
  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (
      !confirm(
        `Bạn có chắc chắn muốn xóa ${selectedIds.length} sinh viên đã chọn? Hành động này không thể hoàn tác!`
      )
    ) {
      return;
    }

    setIsDeletingBulk(true);
    try {
      const res = await fetch("/api/admin/students", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await res.json();
      if (data.success) {
        alert(data.message || `Đã xóa thành công ${selectedIds.length} sinh viên.`);
        setSelectedIds([]);
        fetchStudents();
      } else {
        alert(data.error || "Xóa sinh viên thất bại");
      }
    } catch {
      alert("Lỗi kết nối khi xóa danh sách sinh viên");
    } finally {
      setIsDeletingBulk(false);
    }
  };

  // Single Delete
  const handleDeleteStudent = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa sinh viên "${name}" khỏi hệ thống?`)) return;

    try {
      const res = await fetch(`/api/admin/students/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setSelectedIds(selectedIds.filter((item) => item !== id));
        fetchStudents();
      } else {
        alert(data.error || "Xóa sinh viên thất bại");
      }
    } catch {
      alert("Lỗi kết nối khi xóa");
    }
  };

  // Export Excel
  const handleExportExcel = () => {
    const params = new URLSearchParams();
    if (search.trim()) params.append("search", search.trim());
    if (selectedFacultyId !== "ALL") params.append("facultyId", selectedFacultyId);
    if (selectedClassId !== "ALL") params.append("classId", selectedClassId);

    window.open(`/api/admin/students/export?${params.toString()}`, "_blank");
  };

  // Tải file Excel mẫu
  const downloadSampleTemplate = () => {
    const sampleData = [
      {
        "Mã HSSV": "202500001",
        "Họ và tên": "Nguyễn Văn An",
        "Giới tính": "Nam",
        "Ngày sinh": "15/08/2005",
        "Số CCCD": "079205001234",
        "Số điện thoại": "0901234567",
        "Email": "nguyenvanan@gmail.com",
        "Mã Lớp": classes[0]?.code || "25CD-CNTT1",
        "Tên Lớp": classes[0]?.name || "Cao đẳng Công nghệ Thông tin 1",
        "Khoa": faculties[0]?.name || "Khoa Công Nghệ Thông Tin",
        "Cơ sở đào tạo": "Cơ sở 1 (Cao Lỗ)",
        "Niên khóa": "2024 - 2027",
        "Địa chỉ": "Quận 8, TP.HCM",
        "Trạng thái": "Đang học",
        "Ghi chú": "Sinh viên khóa 2024",
      },
      {
        "Mã HSSV": "202500002",
        "Họ và tên": "Trần Thị Bích",
        "Giới tính": "Nữ",
        "Ngày sinh": "20/11/2005",
        "Số CCCD": "079205009876",
        "Số điện thoại": "0987654321",
        "Email": "tranthibich@gmail.com",
        "Mã Lớp": classes[0]?.code || "25CD-CNTT1",
        "Tên Lớp": classes[0]?.name || "Cao đẳng Công nghệ Thông tin 1",
        "Khoa": faculties[0]?.name || "Khoa Công Nghệ Thông Tin",
        "Cơ sở đào tạo": "Cơ sở 1 (Cao Lỗ)",
        "Niên khóa": "2024 - 2027",
        "Địa chỉ": "Bình Chánh, TP.HCM",
        "Trạng thái": "Đang học",
        "Ghi chú": "",
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    ws["!cols"] = [
      { wch: 14 },
      { wch: 22 },
      { wch: 10 },
      { wch: 14 },
      { wch: 16 },
      { wch: 14 },
      { wch: 25 },
      { wch: 16 },
      { wch: 30 },
      { wch: 25 },
      { wch: 20 },
      { wch: 14 },
      { wch: 20 },
      { wch: 12 },
      { wch: 20 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mau_Import_Sinh_Vien");
    XLSX.writeFile(wb, "File_Mau_Import_Sinh_Vien.xlsx");
  };

  // Đọc file Excel từ Client để xem trước
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setImportError("");
    setImportSuccess("");

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const data = XLSX.utils.sheet_to_json(ws);

        if (!data || data.length === 0) {
          setImportError("File Excel không có dữ liệu!");
          setImportRows([]);
          return;
        }

        setImportRows(data);
      } catch (err: any) {
        setImportError("Không thể đọc file Excel: " + (err.message || "Định dạng không hợp lệ"));
        setImportRows([]);
      }
    };
    reader.readAsBinaryString(file);
  };

  // Gửi dữ liệu Import lên Server
  const handleExecuteImport = async () => {
    if (importRows.length === 0) {
      setImportError("Chưa có dữ liệu sinh viên nào để nhập");
      return;
    }

    setImportLoading(true);
    setImportError("");
    setImportSuccess("");

    try {
      const res = await fetch("/api/admin/students/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          students: importRows,
          defaultClassId: importDefaultClassId || classes[0]?.id || "",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setImportError(data.error || "Nhập dữ liệu thất bại");
      } else {
        setImportSuccess(data.message || "Nhập sinh viên thành công!");
        fetchStudents();
        setTimeout(() => {
          setIsOpenImportModal(false);
          setImportRows([]);
          setImportFileName("");
          setImportSuccess("");
        }, 1800);
      }
    } catch {
      setImportError("Lỗi kết nối tới máy chủ khi nhập file Excel");
    } finally {
      setImportLoading(false);
    }
  };

  // Modal Add / Edit
  const openAddModal = () => {
    setEditingStudent(null);
    setModalFacultyId("");
    setFormData({
      studentCode: "",
      fullName: "",
      gender: "Nam",
      dateOfBirth: "",
      classId: classes[0]?.id || "",
      status: "Đang học",
      phone: "",
      email: "",
      citizenId: "",
      address: "",
      note: "",
    });
    setModalError("");
    setIsOpenModal(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setModalFacultyId(student.class?.faculty?.id || "");
    setFormData({
      studentCode: student.studentCode,
      fullName: student.fullName,
      gender: student.gender,
      dateOfBirth: student.dateOfBirth,
      classId: student.classId,
      status: student.status,
      phone: student.phone || "",
      email: student.email || "",
      citizenId: student.citizenId || "",
      address: student.address || "",
      note: student.note || "",
    });
    setModalError("");
    setIsOpenModal(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentCode || !formData.fullName || !formData.classId) {
      setModalError("Vui lòng nhập đầy đủ các trường bắt buộc (*)");
      return;
    }

    setModalLoading(true);
    setModalError("");

    try {
      const url = editingStudent
        ? `/api/admin/students/${editingStudent.id}`
        : "/api/admin/students";
      const method = editingStudent ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setModalError(data.error || "Lưu thông tin sinh viên thất bại");
      } else {
        setIsOpenModal(false);
        fetchStudents();
      }
    } catch {
      setModalError("Lỗi kết nối tới máy chủ khi lưu");
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <div className="space-y-6 w-full max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Học Sinh - Sinh Viên
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Danh sách người học phục vụ tra cứu đăng ký và cấp giấy xác nhận trực tuyến ({totalCount} HSSV).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Nút Xuất Excel */}
          <button
            onClick={handleExportExcel}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-xs flex items-center gap-1.5 transition-all hover:scale-105"
            title="Xuất toàn bộ danh sách hiện tại ra file Excel"
          >
            <Download className="w-4 h-4" /> Xuất Excel
          </button>

          {/* Nút Nhập Excel */}
          <button
            onClick={() => {
              setImportRows([]);
              setImportFileName("");
              setImportError("");
              setImportSuccess("");
              setImportDefaultClassId(classes[0]?.id || "");
              setIsOpenImportModal(true);
            }}
            className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm shadow-xs flex items-center gap-1.5 transition-all hover:scale-105"
            title="Nhập danh sách sinh viên hàng loạt từ file Excel"
          >
            <Upload className="w-4 h-4" /> Nhập Excel
          </button>

          {/* Nút Thêm Mới */}
          <button
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-xs flex items-center gap-2 transition-all hover:scale-105"
          >
            <Plus className="w-4 h-4" /> Thêm Sinh viên
          </button>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Tìm theo Mã HSSV, Họ và tên, SĐT, Email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Bộ lọc Khoa */}
          <div className="w-full sm:w-60">
            <select
              value={selectedFacultyId}
              onChange={(e) => {
                setSelectedFacultyId(e.target.value);
                setSelectedClassId("ALL");
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">Tất cả các Khoa ({faculties.length})</option>
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.code} - {f.name}
                </option>
              ))}
            </select>
          </div>

          {/* Bộ lọc Lớp */}
          <div className="w-full sm:w-60">
            <select
              value={selectedClassId}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">
                {selectedFacultyId === "ALL"
                  ? `Tất cả các lớp (${classes.length})`
                  : `Tất cả lớp thuộc Khoa (${classes.filter((c) => c.facultyId === selectedFacultyId).length})`}
              </option>
              {classes
                .filter((c) => selectedFacultyId === "ALL" || c.facultyId === selectedFacultyId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </option>
                ))}
            </select>
          </div>

          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors shrink-0"
          >
            Tìm kiếm
          </button>
        </form>
      </div>

      {/* Bulk Action Bar (Hiển thị khi có chọn ít nhất 1 sinh viên) */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 px-4 bg-blue-50 border border-blue-200 rounded-2xl flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-150">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-blue-900 font-bold">
            <CheckSquare className="w-4 h-4 text-blue-600" />
            <span>
              Đã chọn <strong className="text-blue-700">{selectedIds.length}</strong> / {students.length} sinh viên trên trang này
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              Bỏ chọn tất cả
            </button>
            <button
              onClick={handleBulkDelete}
              disabled={isDeletingBulk}
              className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              {isDeletingBulk ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
              Xóa {selectedIds.length} sinh viên đã chọn
            </button>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="text-sm">Đang tải danh sách sinh viên...</span>
          </div>
        ) : students.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-sm">
            Không tìm thấy sinh viên nào theo điều kiện tìm kiếm.
          </div>
        ) : (
          <div>
            {/* Mobile Card List (< sm) */}
            <div className="sm:hidden divide-y divide-slate-200">
              <div className="p-3 bg-slate-50 flex items-center justify-between border-b border-slate-200">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                  <span>Chọn tất cả ({students.length})</span>
                </label>
              </div>

              {students.map((s, idx) => {
                const stt = (page - 1) * 25 + idx + 1;
                const isSelected = selectedIds.includes(s.id);

                return (
                  <div
                    key={s.id}
                    className={`p-4 space-y-2.5 transition-colors ${
                      isSelected ? "bg-blue-50/50" : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(s.id)}
                          className="w-4 h-4 rounded text-blue-600"
                        />
                        <span className="text-xs font-bold text-slate-400">#{stt}</span>
                        <span className="font-mono font-bold text-blue-700 text-xs">
                          {s.studentCode}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {s.status}
                      </span>
                    </div>

                    <div>
                      <div className="font-bold text-slate-900 text-sm">{s.fullName}</div>
                      <div className="text-slate-500 text-xs mt-0.5">
                        {s.class.name} • {s.gender} ({s.dateOfBirth || "—"})
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 truncate">
                      {s.class.faculty.name}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="text-xs text-slate-500">
                        Đã nộp đơn: <strong className="text-blue-700">{s._count?.certificateRequests || 0}</strong>
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditModal(s)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Chỉnh sửa"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteStudent(s.id, s.fullName)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (>= sm) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                        title="Chọn tất cả trên trang này"
                      />
                    </th>
                    <th className="py-3 px-3 w-12 text-center">STT</th>
                    <th className="py-3 px-4">Mã HSSV</th>
                    <th className="py-3 px-4">Họ và tên</th>
                    <th className="py-3 px-3 text-center">Giới tính</th>
                    <th className="py-3 px-4">Ngày sinh</th>
                    <th className="py-3 px-4">Lớp học</th>
                    <th className="py-3 px-4">Khoa</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-center">Đã nộp đơn</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((s, idx) => {
                    const stt = (page - 1) * 25 + idx + 1;
                    const isSelected = selectedIds.includes(s.id);

                    return (
                      <tr
                        key={s.id}
                        className={`transition-colors ${
                          isSelected ? "bg-blue-50/60" : "hover:bg-slate-50/80"
                        }`}
                      >
                        <td className="py-3 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(s.id)}
                            className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-slate-400 font-mono">
                          {stt}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                          {s.studentCode}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                          {s.fullName}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-600">{s.gender}</td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap font-mono">
                          {s.dateOfBirth || "—"}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                          {s.class.name}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {s.class.faculty.name}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span className="font-bold text-blue-600">
                            {s._count?.certificateRequests || 0}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => openEditModal(s)}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Sửa thông tin"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteStudent(s.id, s.fullName)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Xóa sinh viên"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Tổng số {totalCount} sinh viên (Trang {page} / {totalPages})
            </span>
            <div className="flex gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-100"
              >
                Trước
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-slate-300 disabled:opacity-40 hover:bg-slate-100"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL: IMPORT EXCEL ================= */}
      {isOpenImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base">Nhập danh sách Sinh viên từ Excel</h3>
              </div>
              <button
                onClick={() => setIsOpenImportModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs sm:text-sm">
              {/* Bước 1: Tải mẫu & Chọn file */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
                <div>
                  <h4 className="font-bold text-slate-800">1. Tải file mẫu chuẩn Excel</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    File mẫu gồm đầy đủ các cột Mã HSSV, Họ tên, Giới tính, Ngày sinh, Lớp...
                  </p>
                </div>
                <button
                  type="button"
                  onClick={downloadSampleTemplate}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-2xs"
                >
                  <Download className="w-4 h-4 text-emerald-600" /> Tải file mẫu .xlsx
                </button>
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1.5">
                  2. Chọn file Excel danh sách sinh viên (.xlsx, .xls)
                </label>
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={handleFileUpload}
                  className="block w-full text-xs text-slate-600 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer border border-slate-300 rounded-xl p-2 bg-white"
                />
              </div>

              {/* Lớp mặc định nếu không có cột lớp */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lớp học mặc định (Nếu dòng Excel chưa ghi mã lớp):
                </label>
                <select
                  value={importDefaultClassId}
                  onChange={(e) => setImportDefaultClassId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.name} ({c.faculty?.name || ""})
                    </option>
                  ))}
                </select>
              </div>

              {/* Xem trước dữ liệu */}
              {importRows.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-xs">
                      Xem trước dữ liệu ({importRows.length} dòng được đọc từ file "{importFileName}"):
                    </span>
                    <span className="text-[11px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md">
                      Hợp lệ
                    </span>
                  </div>

                  <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-slate-100 text-slate-600 font-bold sticky top-0">
                        <tr>
                          <th className="p-2">Mã HSSV</th>
                          <th className="p-2">Họ và tên</th>
                          <th className="p-2">Giới tính</th>
                          <th className="p-2">Ngày sinh</th>
                          <th className="p-2">Lớp</th>
                          <th className="p-2">SĐT</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importRows.slice(0, 10).map((row, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="p-2 font-mono font-bold text-blue-700">
                              {row["Mã HSSV"] || row.studentCode || "—"}
                            </td>
                            <td className="p-2 font-semibold text-slate-800">
                              {row["Họ và tên"] || row.fullName || "—"}
                            </td>
                            <td className="p-2 text-slate-600">
                              {row["Giới tính"] || row.gender || "Nam"}
                            </td>
                            <td className="p-2 text-slate-600">
                              {row["Ngày sinh"] || row.dateOfBirth || "—"}
                            </td>
                            <td className="p-2 text-slate-600">
                              {row["Mã Lớp"] || row.classCode || row["Lớp"] || "—"}
                            </td>
                            <td className="p-2 text-slate-600">
                              {row["Số điện thoại"] || row.phone || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {importRows.length > 10 && (
                    <div className="text-[11px] text-slate-400 text-center">
                      ... và {importRows.length - 10} sinh viên khác
                    </div>
                  )}
                </div>
              )}

              {importError && (
                <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {importSuccess && (
                <div className="p-3 bg-emerald-50 text-emerald-700 text-xs rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{importSuccess}</span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpenImportModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={importLoading || importRows.length === 0}
                  onClick={handleExecuteImport}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-2 disabled:opacity-50 shadow-xs"
                >
                  {importLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Xác nhận nạp {importRows.length > 0 ? `${importRows.length} sinh viên` : ""} vào hệ thống
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD / EDIT STUDENT ================= */}
      {isOpenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="font-bold text-base">
                {editingStudent ? "Chỉnh sửa thông tin Sinh viên" : "Thêm Sinh viên mới"}
              </h3>
              <button
                onClick={() => setIsOpenModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-6 space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mã HSSV <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.studentCode}
                    onChange={(e) => setFormData({ ...formData, studentCode: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold bg-white text-slate-900"
                    placeholder="VD: 202500001"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Khoa đào tạo
                  </label>
                  <select
                    value={modalFacultyId}
                    onChange={(e) => {
                      const fId = e.target.value;
                      setModalFacultyId(fId);
                      const filtered = fId ? classes.filter((c) => c.facultyId === fId) : classes;
                      setFormData({ ...formData, classId: filtered[0]?.id || "" });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="">-- Tất cả khoa / Chọn để lọc lớp --</option>
                    {faculties.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.code} - {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lớp học <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.classId}
                    onChange={(e) => {
                      const cId = e.target.value;
                      setFormData({ ...formData, classId: cId });
                      const found = classes.find((c) => c.id === cId);
                      if (found && found.facultyId) {
                        setModalFacultyId(found.facultyId);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                    required
                  >
                    <option value="">-- Chọn lớp học --</option>
                    {classes
                      .filter((c) => !modalFacultyId || c.facultyId === modalFacultyId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} ({c.name})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trạng thái
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="Đang học">Đang học</option>
                    <option value="Bảo lưu">Bảo lưu</option>
                    <option value="Đã tốt nghiệp">Đã tốt nghiệp</option>
                    <option value="Thôi học">Thôi học</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Họ và tên đầy đủ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold bg-white text-slate-900"
                    placeholder="VD: Nguyễn Văn An"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Giới tính
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ngày sinh (DD/MM/YYYY)
                  </label>
                  <input
                    type="text"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                    placeholder="15/08/2005"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số CCCD / CMND
                  </label>
                  <input
                    type="text"
                    value={formData.citizenId}
                    onChange={(e) => setFormData({ ...formData, citizenId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                    placeholder="079..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                    placeholder="090..."
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email liên hệ
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                    placeholder="sinhvien@gmail.com"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Địa chỉ liên hệ
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                    placeholder="Số nhà, đường, phường, quận..."
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ghi chú
                  </label>
                  <input
                    type="text"
                    value={formData.note}
                    onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                    placeholder="Ghi chú thêm..."
                  />
                </div>
              </div>

              {modalError && (
                <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  {modalError}
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpenModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 disabled:opacity-50"
                >
                  {modalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Lưu sinh viên
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
