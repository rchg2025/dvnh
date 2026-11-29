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
} from "lucide-react";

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
        console.error("Lỗi tải danh mục lớp/khoa:", err);
      }
    }
    loadMetadata();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchStudents();
  };

  const openAddModal = () => {
    setEditingStudent(null);
    const initialFacultyId = selectedFacultyId !== "ALL" ? selectedFacultyId : "";
    setModalFacultyId(initialFacultyId);
    const availableClasses = initialFacultyId
      ? classes.filter((c) => c.facultyId === initialFacultyId)
      : classes;
    setFormData({
      studentCode: "",
      fullName: "",
      gender: "Nam",
      dateOfBirth: "",
      classId: availableClasses[0]?.id || "",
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

  const handleDeleteStudent = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa sinh viên "${name}" khỏi hệ thống?`)) return;

    try {
      const res = await fetch(`/api/admin/students/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        fetchStudents();
      } else {
        alert(data.error || "Xóa sinh viên thất bại");
      }
    } catch {
      alert("Lỗi kết nối khi xóa");
    }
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
            Danh sách người học phục vụ tra cứu đăng ký và cấp giấy xác nhận trực tuyến.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center gap-2 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4" /> Thêm Sinh viên mới
        </button>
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
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500"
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
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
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
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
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
              {students.map((s) => (
                <div key={s.id} className="p-4 space-y-2.5 bg-white hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-blue-700 text-xs">
                      {s.studentCode}
                    </span>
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
              ))}
            </div>

            {/* Desktop Table View (>= sm) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Mã HSSV</th>
                    <th className="py-3 px-4">Họ và tên</th>
                    <th className="py-3 px-4">Giới tính</th>
                    <th className="py-3 px-4">Ngày sinh</th>
                    <th className="py-3 px-4">Lớp học</th>
                    <th className="py-3 px-4">Khoa</th>
                    <th className="py-3 px-4">Trạng thái</th>
                    <th className="py-3 px-4 text-center">Đã nộp đơn</th>
                    <th className="py-3 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-blue-700 whitespace-nowrap">
                        {s.studentCode}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {s.fullName}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{s.gender}</td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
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
                  ))}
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    placeholder="15/08/2005"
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                    placeholder="090..."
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
