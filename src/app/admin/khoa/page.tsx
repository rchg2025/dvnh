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
} from "lucide-react";

interface FacultyItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  email?: string;
  phone?: string;
  office?: string;
  _count?: {
    classes: number;
  };
}

export default function FacultyManagementPage() {
  const [faculties, setFaculties] = useState<FacultyItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal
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

  return (
    <div className="space-y-6 w-full max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Khoa Đào Tạo
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Cơ cấu các khoa chuyên môn, thông tin văn phòng khoa và đầu mối liên hệ.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center gap-2 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4" /> Thêm Khoa mới
        </button>
      </div>

      {/* Grid of Faculties */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <span className="text-sm">Đang tải danh sách khoa...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {faculties.map((f) => (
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

                <h3 className="font-bold text-slate-900 text-lg leading-snug">{f.name}</h3>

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
                <span className="font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg">
                  {f._count?.classes || 0} Lớp học
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Add / Edit Faculty */}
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
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="VD: KHOA_CNTT, KHOA_OTO..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold uppercase"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên Khoa đào tạo <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="VD: Khoa Công nghệ Thông tin"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mô tả / Ngành đào tạo
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Mô tả tóm tắt các chuyên ngành trực thuộc khoa..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Khoa
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="khoa@truong.edu.vn"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="028.3868...."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Văn phòng Khoa
                </label>
                <input
                  type="text"
                  value={formData.office}
                  onChange={(e) => setFormData({ ...formData, office: e.target.value })}
                  placeholder="VD: Phòng A201 - Cơ sở Phan Văn Trị"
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
