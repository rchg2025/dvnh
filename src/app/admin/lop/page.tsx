"use client";

import { useState, useEffect } from "react";
import {
  GraduationCap,
  Plus,
  Edit,
  Trash2,
  Building2,
  Users,
  Loader2,
  X,
  AlertCircle,
  MapPin,
  Calendar,
  LayoutGrid,
  List,
  Search,
  Download,
  Eye,
  CheckCircle2,
} from "lucide-react";

interface ClassItem {
  id: string;
  code: string;
  name: string;
  campus?: string;
  academicYear?: string;
  facultyId: string;
  faculty: {
    id: string;
    code: string;
    name: string;
  };
  _count?: {
    students: number;
  };
}

interface StudentInClass {
  id: string;
  studentCode: string;
  fullName: string;
  gender: string;
  dateOfBirth: string;
  citizenId?: string;
  phone?: string;
  email?: string;
  status: string;
}

export default function ClassManagementPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [faculties, setFaculties] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // View Mode: grid or list
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterFacultyId, setFilterFacultyId] = useState("ALL");

  // Modal Add / Edit Class
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    campus: "Cơ sở 1 (47 Cao Lỗ, P. Chánh Hưng, TP.HCM)",
    academicYear: "2024 - 2027",
    facultyId: "",
  });
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");

  // Modal View Students of Class
  const [viewingClass, setViewingClass] = useState<ClassItem | null>(null);
  const [classStudents, setClassStudents] = useState<StudentInClass[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [studentSearch, setStudentSearch] = useState("");

  const fetchClassesAndFaculties = async () => {
    setIsLoading(true);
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
      console.error("Lỗi tải lớp học:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClassesAndFaculties();
  }, []);

  const openAddModal = () => {
    setEditingClass(null);
    setFormData({
      code: "",
      name: "",
      campus: "Cơ sở 1 (47 Cao Lỗ, P. Chánh Hưng, TP.HCM)",
      academicYear: "2024 - 2027",
      facultyId: faculties[0]?.id || "",
    });
    setModalError("");
    setIsOpenModal(true);
  };

  const openEditModal = (c: ClassItem) => {
    setEditingClass(c);
    setFormData({
      code: c.code,
      name: c.name,
      campus: c.campus || "",
      academicYear: c.academicYear || "",
      facultyId: c.facultyId,
    });
    setModalError("");
    setIsOpenModal(true);
  };

  const handleDeleteClass = async (id: string, code: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa lớp "${code}"? Tất cả sinh viên trong lớp sẽ bị ảnh hưởng.`)) return;

    try {
      const res = await fetch(`/api/admin/classes/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        fetchClassesAndFaculties();
      } else {
        alert(data.error || "Xóa lớp thất bại");
      }
    } catch {
      alert("Lỗi kết nối khi xóa");
    }
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code || !formData.facultyId) {
      setModalError("Vui lòng điền mã lớp và chọn khoa");
      return;
    }

    setModalLoading(true);
    setModalError("");

    try {
      const url = editingClass
        ? `/api/admin/classes/${editingClass.id}`
        : "/api/admin/classes";
      const method = editingClass ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setModalError(data.error || "Lưu thông tin lớp thất bại");
      } else {
        setIsOpenModal(false);
        fetchClassesAndFaculties();
      }
    } catch {
      setModalError("Lỗi kết nối khi lưu lớp");
    } finally {
      setModalLoading(false);
    }
  };

  // Xem danh sách sinh viên của lớp
  const handleOpenStudentsModal = async (c: ClassItem) => {
    setViewingClass(c);
    setClassStudents([]);
    setStudentSearch("");
    setLoadingStudents(true);

    try {
      const res = await fetch(`/api/admin/students?classId=${c.id}&limit=1000`);
      const data = await res.json();
      if (data.success) {
        setClassStudents(data.students || []);
      }
    } catch (err) {
      console.error("Lỗi tải sinh viên trong lớp:", err);
    } finally {
      setLoadingStudents(false);
    }
  };

  // Lọc danh sách lớp
  const filteredClasses = classes.filter((c) => {
    const matchSearch =
      !searchTerm.trim() ||
      c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchFaculty = filterFacultyId === "ALL" || c.facultyId === filterFacultyId;
    return matchSearch && matchFaculty;
  });

  // Lọc sinh viên trong modal
  const filteredStudents = classStudents.filter((s) => {
    if (!studentSearch.trim()) return true;
    const term = studentSearch.toLowerCase();
    return (
      s.studentCode.toLowerCase().includes(term) ||
      s.fullName.toLowerCase().includes(term) ||
      (s.phone && s.phone.includes(term)) ||
      (s.email && s.email.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6 w-full max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Lớp Học
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Danh mục các lớp học, cơ sở đào tạo và danh sách sinh viên trực thuộc ({classes.length} lớp).
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-xs flex items-center gap-2 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4" /> Thêm Lớp mới
        </button>
      </div>

      {/* Filter Bar & View Toggle */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto flex-1">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Tìm theo Mã lớp, Tên lớp..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          <div className="w-full sm:w-64">
            <select
              value={filterFacultyId}
              onChange={(e) => setFilterFacultyId(e.target.value)}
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
        </div>

        {/* View Mode Toggle: Grid vs List */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-end sm:self-auto border border-slate-200">
          <button
            onClick={() => setViewMode("list")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              viewMode === "list"
                ? "bg-white text-blue-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
            title="Hiển thị dạng bảng danh sách"
          >
            <List className="w-4 h-4" /> Dạng danh sách
          </button>
          <button
            onClick={() => setViewMode("grid")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              viewMode === "grid"
                ? "bg-white text-blue-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
            title="Hiển thị dạng thẻ lưới"
          >
            <LayoutGrid className="w-4 h-4" /> Dạng lưới
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <span className="text-sm">Đang tải danh sách lớp học...</span>
        </div>
      ) : filteredClasses.length === 0 ? (
        <div className="bg-white py-16 text-center text-slate-400 text-sm rounded-2xl border border-slate-200 shadow-2xs">
          Không tìm thấy lớp học nào theo điều kiện tìm kiếm.
        </div>
      ) : viewMode === "list" ? (
        /* ================= KIỂU HIỂN THỊ DẠNG DANH SÁCH (BẢNG) ================= */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3 w-12 text-center">STT</th>
                  <th className="py-3 px-4">Mã Lớp</th>
                  <th className="py-3 px-4">Tên Lớp học</th>
                  <th className="py-3 px-4">Khoa trực thuộc</th>
                  <th className="py-3 px-4">Cơ sở đào tạo</th>
                  <th className="py-3 px-4">Niên khóa</th>
                  <th className="py-3 px-4 text-center">Sĩ số SV</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClasses.map((c, idx) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 text-center font-bold text-slate-400 font-mono">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                      {c.code}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <button
                        onClick={() => handleOpenStudentsModal(c)}
                        className="text-left hover:text-blue-600 hover:underline transition-colors"
                        title="Bấm để xem danh sách sinh viên"
                      >
                        {c.name}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span>{c.faculty.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {c.campus || "Cơ sở đào tạo TP.HCM"}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap font-mono">
                      {c.academicYear || "2024 - 2027"}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <button
                        onClick={() => handleOpenStudentsModal(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
                        title="Bấm để xem danh sách sinh viên lớp này"
                      >
                        <Users className="w-3.5 h-3.5" />
                        {c._count?.students || 0} SV
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenStudentsModal(c)}
                          className="px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-lg flex items-center gap-1 transition-colors"
                          title="Xem danh sách sinh viên"
                        >
                          <Eye className="w-3.5 h-3.5" /> Xem SV
                        </button>
                        <button
                          onClick={() => openEditModal(c)}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Sửa lớp"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClass(c.id, c.code)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Xóa lớp"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ================= KIỂU HIỂN THỊ DẠNG LƯỚI (GRID) ================= */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClasses.map((c) => (
            <div
              key={c.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <span className="font-mono font-bold text-base px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg">
                    {c.code}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(c)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Sửa lớp"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteClass(c.id, c.code)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Xóa lớp"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3
                  onClick={() => handleOpenStudentsModal(c)}
                  className="font-bold text-slate-900 text-base cursor-pointer hover:text-blue-600 transition-colors"
                  title="Bấm để xem danh sách sinh viên"
                >
                  {c.name}
                </h3>

                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="truncate">{c.faculty.name}</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{c.campus || "Cơ sở đào tạo TP.HCM"}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Niên khóa: {c.academicYear || "2024 - 2027"}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Quy mô lớp:</span>
                <button
                  onClick={() => handleOpenStudentsModal(c)}
                  className="font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors"
                  title="Bấm xem chi tiết danh sách sinh viên"
                >
                  <Users className="w-3.5 h-3.5" />
                  {c._count?.students || 0} Sinh viên →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================= MODAL: DANH SÁCH SINH VIÊN KHI CHỌN LỚP ================= */}
      {viewingClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-lg bg-blue-600 text-xs font-mono font-bold text-white">
                    {viewingClass.code}
                  </span>
                  <h3 className="font-bold text-base text-white">
                    {viewingClass.name}
                  </h3>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Khoa: {viewingClass.faculty.name} • Sĩ số: {classStudents.length} sinh viên
                </p>
              </div>
              <button
                onClick={() => setViewingClass(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Toolbar */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Lọc theo Mã HSSV, Họ và tên, SĐT..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => {
                    window.open(
                      `/api/admin/students/export?classId=${viewingClass.id}`,
                      "_blank"
                    );
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-4 h-4" /> Xuất Excel Lớp
                </button>
              </div>
            </div>

            {/* Modal Table Body */}
            <div className="p-4 max-h-[60vh] overflow-y-auto">
              {loadingStudents ? (
                <div className="py-16 flex flex-col items-center justify-center text-slate-500 gap-2">
                  <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
                  <span className="text-xs">Đang tải danh sách sinh viên trong lớp...</span>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  {studentSearch
                    ? "Không tìm thấy sinh viên nào khớp với từ khóa tìm kiếm."
                    : "Lớp học này hiện chưa có sinh viên nào."}
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[11px] border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3 w-10 text-center">STT</th>
                        <th className="py-2.5 px-3">Mã HSSV</th>
                        <th className="py-2.5 px-3">Họ và tên</th>
                        <th className="py-2.5 px-2 text-center">Giới tính</th>
                        <th className="py-2.5 px-3">Ngày sinh</th>
                        <th className="py-2.5 px-3">Số CCCD</th>
                        <th className="py-2.5 px-3">Điện thoại</th>
                        <th className="py-2.5 px-3">Email</th>
                        <th className="py-2.5 px-3">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.map((s, i) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-2 px-3 text-center font-bold text-slate-400 font-mono">
                            {i + 1}
                          </td>
                          <td className="py-2 px-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                            {s.studentCode}
                          </td>
                          <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">
                            {s.fullName}
                          </td>
                          <td className="py-2 px-2 text-center text-slate-600">{s.gender}</td>
                          <td className="py-2 px-3 text-slate-600 whitespace-nowrap font-mono">
                            {s.dateOfBirth || "—"}
                          </td>
                          <td className="py-2 px-3 text-slate-600 whitespace-nowrap font-mono">
                            {s.citizenId || "—"}
                          </td>
                          <td className="py-2 px-3 text-slate-600 whitespace-nowrap font-mono">
                            {s.phone || "—"}
                          </td>
                          <td className="py-2 px-3 text-slate-600 truncate max-w-[150px]">
                            {s.email || "—"}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {s.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs">
              <span className="text-slate-500">
                Hiển thị {filteredStudents.length} / {classStudents.length} sinh viên
              </span>
              <button
                type="button"
                onClick={() => setViewingClass(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD / EDIT CLASS ================= */}
      {isOpenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="font-bold text-base">
                {editingClass ? "Chỉnh sửa Lớp học" : "Thêm Lớp học mới"}
              </h3>
              <button
                onClick={() => setIsOpenModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveClass} className="p-6 space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mã Lớp học <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold bg-white text-slate-900"
                  placeholder="VD: 25CD-CNTT1"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên Lớp đầy đủ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium bg-white text-slate-900"
                  placeholder="VD: Cao đẳng Công nghệ Thông tin Khóa 2025 - Lớp 1"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Khoa trực thuộc <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.facultyId}
                  onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium"
                  required
                >
                  <option value="">-- Chọn Khoa --</option>
                  {faculties.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.code} - {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cơ sở đào tạo
                </label>
                <input
                  type="text"
                  value={formData.campus}
                  onChange={(e) => setFormData({ ...formData, campus: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                  placeholder="Cơ sở 1 (47 Cao Lỗ, P. Chánh Hưng, TP.HCM)"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Niên khóa đào tạo
                </label>
                <input
                  type="text"
                  value={formData.academicYear}
                  onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono bg-white text-slate-900"
                  placeholder="2024 - 2027"
                />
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
                  Lưu Lớp học
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
