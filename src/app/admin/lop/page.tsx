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

export default function ClassManagementPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [faculties, setFaculties] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    campus: "Cơ sở 4, 5 (648/28 CMT8, P. Nhiêu Lộc, TP.HCM)",
    academicYear: "2024 - 2027",
    facultyId: "",
  });
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");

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
      campus: "Cơ sở 4, 5 (648/28 CMT8, P. Nhiêu Lộc, TP.HCM)",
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

  return (
    <div className="space-y-6 w-full max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Lớp Học
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Danh mục các lớp học, cơ sở đào tạo và khoa trực thuộc.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center gap-2 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4" /> Thêm Lớp mới
        </button>
      </div>

      {/* Grid of Classes */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <span className="text-sm">Đang tải danh sách lớp học...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.map((c) => (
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

                <h3 className="font-bold text-slate-900 text-base">{c.name}</h3>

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
                <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                  {c._count?.students || 0} Sinh viên
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Add / Edit Class */}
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
                  Mã Lớp <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="VD: CNOT_K15, DH26A..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold uppercase"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên hiển thị Lớp
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="VD: Lớp Công nghệ Ô tô K15"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Khoa trực thuộc <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.facultyId}
                  onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  required
                >
                  <option value="">-- Chọn Khoa --</option>
                  {faculties.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cơ sở đào tạo
                </label>
                <select
                  value={formData.campus}
                  onChange={(e) => setFormData({ ...formData, campus: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="Cơ sở 1 (47 Cao Lỗ, P. Chánh Hưng, TP.HCM)">
                    Cơ sở 1 (47 Cao Lỗ, P. Chánh Hưng, TP.HCM)
                  </option>
                  <option value="Cơ sở 2 (89-91 Bùi Minh Trực, P. Bình Đông, TP.HCM)">
                    Cơ sở 2 (89-91 Bùi Minh Trực, P. Bình Đông, TP.HCM)
                  </option>
                  <option value="Cơ sở 3 (1022 Tạ Quang Bửu, P. Bình Đông, TP.HCM)">
                    Cơ sở 3 (1022 Tạ Quang Bửu, P. Bình Đông, TP.HCM)
                  </option>
                  <option value="Cơ sở 4, 5 (648/28 CMT8, P. Nhiêu Lộc, TP.HCM)">
                    Cơ sở 4, 5 (648/28 CMT8, P. Nhiêu Lộc, TP.HCM)
                  </option>
                  <option value="Cơ sở 6, 7 (235 Phan Văn Trị, P. Bình Lợi Trung, TP.HCM)">
                    Cơ sở 6, 7 (235 Phan Văn Trị, P. Bình Lợi Trung, TP.HCM)
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Niên khóa
                </label>
                <input
                  type="text"
                  value={formData.academicYear}
                  onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                  placeholder="2025 - 2028"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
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
                  Lưu lớp học
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
