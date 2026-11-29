"use client";

import { useState, useEffect } from "react";
import {
  Building2,
  Plus,
  Edit,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Loader2,
  X,
  AlertCircle,
  GraduationCap,
  LayoutGrid,
  List,
  Search,
  Eye,
  Download,
  Users,
} from "lucide-react";

interface FacultyItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  email?: string;
  phone?: string;
  office?: string;
  classes?: Array<{
    id: string;
    code: string;
    name: string;
    campus?: string;
    academicYear?: string;
    _count?: {
      students: number;
    };
  }>;
  _count?: {
    classes: number;
  };
}

export default function FacultyManagementPage() {
  const [faculties, setFaculties] = useState<FacultyItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // View Mode: list or grid
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [searchTerm, setSearchTerm] = useState("");

  // Modal Add / Edit
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState<FacultyItem | null>(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    description: "",
    email: "",
    phone: "",
    office: "",
  });
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");

  // Modal View Classes & Students of Faculty
  const [viewingFaculty, setViewingFaculty] = useState<FacultyItem | null>(null);

  const fetchFaculties = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/faculties");
      const data = await res.json();
      if (data.success) {
        setFaculties(data.faculties || []);
      }
    } catch (err) {
      console.error("Lỗi tải khoa:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFaculties();
  }, []);

  const openAddModal = () => {
    setEditingFaculty(null);
    setFormData({
      code: "",
      name: "",
      description: "",
      email: "",
      phone: "",
      office: "",
    });
    setModalError("");
    setIsOpenModal(true);
  };

  const openEditModal = (f: FacultyItem) => {
    setEditingFaculty(f);
    setFormData({
      code: f.code,
      name: f.name,
      description: f.description || "",
      email: f.email || "",
      phone: f.phone || "",
      office: f.office || "",
    });
    setModalError("");
    setIsOpenModal(true);
  };

  const handleDeleteFaculty = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa "${name}"? Các lớp học thuộc khoa sẽ bị ảnh hưởng.`)) return;

    try {
      const res = await fetch(`/api/admin/faculties/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        fetchFaculties();
      } else {
        alert(data.error || "Xóa khoa thất bại");
      }
    } catch {
      alert("Lỗi kết nối khi xóa");
    }
  };

  const handleSaveFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code || !formData.name) {
      setModalError("Mã khoa và Tên khoa là bắt buộc");
      return;
    }

    setModalLoading(true);
    setModalError("");

    try {
      const url = editingFaculty
        ? `/api/admin/faculties/${editingFaculty.id}`
        : "/api/admin/faculties";
      const method = editingFaculty ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setModalError(data.error || "Lưu thông tin khoa thất bại");
      } else {
        setIsOpenModal(false);
        fetchFaculties();
      }
    } catch {
      setModalError("Lỗi kết nối khi lưu");
    } finally {
      setModalLoading(false);
    }
  };

  // Lọc khoa
  const filteredFaculties = faculties.filter((f) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      f.code.toLowerCase().includes(term) ||
      f.name.toLowerCase().includes(term) ||
      (f.office && f.office.toLowerCase().includes(term)) ||
      (f.email && f.email.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6 w-full max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Khoa Đào Tạo
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Cơ cấu các khoa chuyên môn, thông tin văn phòng khoa và các lớp trực thuộc ({faculties.length} khoa).
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-xs flex items-center gap-2 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4" /> Thêm Khoa mới
        </button>
      </div>

      {/* Filter Bar & View Toggle */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Tìm theo Mã khoa, Tên khoa, Email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-blue-500 font-medium"
          />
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
          <span className="text-sm">Đang tải danh sách khoa...</span>
        </div>
      ) : filteredFaculties.length === 0 ? (
        <div className="bg-white py-16 text-center text-slate-400 text-sm rounded-2xl border border-slate-200 shadow-2xs">
          Không tìm thấy khoa đào tạo nào theo điều kiện tìm kiếm.
        </div>
      ) : viewMode === "list" ? (
        /* ================= KIỂU HIỂN THỊ DẠNG DANH SÁCH (BẢNG) ================= */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[11px] font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3 w-12 text-center">STT</th>
                  <th className="py-3 px-4">Mã Khoa</th>
                  <th className="py-3 px-4">Tên Khoa đào tạo</th>
                  <th className="py-3 px-4">Văn phòng / Cơ sở</th>
                  <th className="py-3 px-4">Email liên hệ</th>
                  <th className="py-3 px-4">Số điện thoại</th>
                  <th className="py-3 px-4 text-center">Số lớp</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFaculties.map((f, idx) => {
                  const classCount = f.classes?.length || f._count?.classes || 0;
                  const totalStudents = (f.classes || []).reduce(
                    (acc, c) => acc + (c._count?.students || 0),
                    0
                  );

                  return (
                    <tr key={f.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 text-center font-bold text-slate-400 font-mono">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-purple-700 whitespace-nowrap">
                        {f.code}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <button
                          onClick={() => setViewingFaculty(f)}
                          className="text-left hover:text-blue-600 hover:underline transition-colors"
                          title="Bấm để xem các lớp và sinh viên trực thuộc"
                        >
                          {f.name}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {f.office || "—"}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {f.email ? (
                          <a
                            href={`mailto:${f.email}`}
                            className="text-blue-600 hover:underline"
                          >
                            {f.email}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap font-mono">
                        {f.phone || "—"}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <button
                          onClick={() => setViewingFaculty(f)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition-colors"
                          title="Bấm để xem chi tiết các lớp và sinh viên"
                        >
                          <Building2 className="w-3.5 h-3.5" />
                          {classCount} Lớp ({totalStudents} SV)
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewingFaculty(f)}
                            className="px-2.5 py-1 text-xs font-semibold text-purple-600 hover:bg-purple-50 rounded-lg flex items-center gap-1 transition-colors"
                            title="Xem chi tiết lớp và sinh viên"
                          >
                            <Eye className="w-3.5 h-3.5" /> Xem Lớp
                          </button>
                          <button
                            onClick={() => openEditModal(f)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Sửa khoa"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteFaculty(f.id, f.name)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Xóa khoa"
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
      ) : (
        /* ================= KIỂU HIỂN THỊ DẠNG LƯỚI (GRID) ================= */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredFaculties.map((f) => {
            const classCount = f.classes?.length || f._count?.classes || 0;
            const totalStudents = (f.classes || []).reduce(
              (acc, c) => acc + (c._count?.students || 0),
              0
            );

            return (
              <div
                key={f.id}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="font-mono font-bold text-xs px-2.5 py-1 bg-purple-50 text-purple-700 rounded-lg">
                      {f.code}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(f)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Sửa khoa"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteFaculty(f.id, f.name)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Xóa khoa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h3
                    onClick={() => setViewingFaculty(f)}
                    className="font-bold text-slate-900 text-lg leading-snug cursor-pointer hover:text-blue-600 transition-colors"
                    title="Bấm để xem các lớp và sinh viên"
                  >
                    {f.name}
                  </h3>

                  {f.description && (
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {f.description}
                    </p>
                  )}

                  <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    {f.office && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{f.office}</span>
                      </div>
                    )}
                    {f.email && (
                      <div className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{f.email}</span>
                      </div>
                    )}
                    {f.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{f.phone}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Quy mô đào tạo:</span>
                  <button
                    onClick={() => setViewingFaculty(f)}
                    className="font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors"
                    title="Xem chi tiết các lớp và sinh viên"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    {classCount} Lớp ({totalStudents} SV) →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= MODAL: XEM DANH SÁCH LỚP & SINH VIÊN THUỘC KHOA ================= */}
      {viewingFaculty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-lg bg-purple-600 text-xs font-mono font-bold text-white">
                    {viewingFaculty.code}
                  </span>
                  <h3 className="font-bold text-base text-white">
                    {viewingFaculty.name}
                  </h3>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Văn phòng: {viewingFaculty.office || "Chưa cập nhật"} • Tổng cộng: {viewingFaculty.classes?.length || 0} lớp học
                </p>
              </div>
              <button
                onClick={() => setViewingFaculty(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Toolbar */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-700">
                Danh sách các lớp học trực thuộc Khoa {viewingFaculty.name}:
              </span>
              <button
                type="button"
                onClick={() => {
                  window.open(
                    `/api/admin/students/export?facultyId=${viewingFaculty.id}`,
                    "_blank"
                  );
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Download className="w-4 h-4" /> Xuất Excel toàn bộ SV Khoa này
              </button>
            </div>

            {/* Classes List */}
            <div className="p-4 max-h-[60vh] overflow-y-auto">
              {(!viewingFaculty.classes || viewingFaculty.classes.length === 0) ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  Khoa này hiện chưa có lớp học nào được tạo.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600 font-bold uppercase text-[11px] border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3 w-10 text-center">STT</th>
                        <th className="py-2.5 px-3">Mã Lớp</th>
                        <th className="py-2.5 px-3">Tên Lớp học</th>
                        <th className="py-2.5 px-3">Cơ sở đào tạo</th>
                        <th className="py-2.5 px-3">Niên khóa</th>
                        <th className="py-2.5 px-3 text-center">Sĩ số SV</th>
                        <th className="py-2.5 px-3 text-right">Tải danh sách</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewingFaculty.classes.map((c, i) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 text-center font-bold text-slate-400 font-mono">
                            {i + 1}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-blue-700 whitespace-nowrap">
                            {c.code}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-slate-900">
                            {c.name}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {c.campus || "Cơ sở TP.HCM"}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap font-mono">
                            {c.academicYear || "2024 - 2027"}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200 text-xs">
                              {c._count?.students || 0} SV
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                window.open(
                                  `/api/admin/students/export?classId=${c.id}`,
                                  "_blank"
                                );
                              }}
                              className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1 transition-colors border border-emerald-200"
                              title="Tải file Excel danh sách sinh viên lớp này"
                            >
                              <Download className="w-3 h-3" /> Excel
                            </button>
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
                Tổng cộng {viewingFaculty.classes?.length || 0} lớp học
              </span>
              <button
                type="button"
                onClick={() => setViewingFaculty(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: ADD / EDIT FACULTY ================= */}
      {isOpenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="font-bold text-base">
                {editingFaculty ? "Chỉnh sửa Khoa" : "Thêm Khoa đào tạo mới"}
              </h3>
              <button
                onClick={() => setIsOpenModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFaculty} className="p-6 space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mã Khoa <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold bg-white text-slate-900"
                  placeholder="VD: CNTT"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên Khoa đầy đủ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-medium bg-white text-slate-900"
                  placeholder="VD: Khoa Công Nghệ Thông Tin"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mô tả / Giới thiệu chuyên môn
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                  rows={2}
                  placeholder="Mô tả ngành nghề đào tạo..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Văn phòng Khoa
                </label>
                <input
                  type="text"
                  value={formData.office}
                  onChange={(e) => setFormData({ ...formData, office: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                  placeholder="Phòng A1.02, Cơ sở 1..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email liên hệ
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900"
                    placeholder="cntt@nsgpc.edu.vn"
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
                    placeholder="028.3868..."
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
                  Lưu Khoa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
