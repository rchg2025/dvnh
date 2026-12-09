"use client";

import { useState, useEffect } from "react";
import {
  FileCheck2,
  Plus,
  Edit,
  Trash2,
  Clock,
  DollarSign,
  FileText,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

interface CertTypeItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  processingDays: number;
  fee: number;
  requiredDocsList: string[];
  templateNote?: string;
  isActive: boolean;
  order: number;
  managers?: { id: string; fullName: string }[];
  _count?: {
    requests: number;
  };
}

interface AssigneeItem {
  id: string;
  fullName: string;
  username: string;
}

export default function CertificateTypeManagementPage() {
  const [types, setTypes] = useState<CertTypeItem[]>([]);
  const [members, setMembers] = useState<AssigneeItem[]>([]);
  const [canAssignMembers, setCanAssignMembers] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Modal
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [editingType, setEditingType] = useState<CertTypeItem | null>(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    description: "",
    processingDays: 1,
    fee: 0,
    requiredDocsText: "",
    templateNote: "",
    managerIds: [] as string[],
    isActive: true,
    order: 0,
  });
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");

  const fetchTypes = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/certificate-types");
      const data = await res.json();
      if (data.success) {
        setTypes(data.certificateTypes || []);
      }
    } catch (err) {
      console.error("Lỗi tải loại giấy:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTypes();
    fetch("/api/admin/certificate-types/assignees")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setMembers(data.members || []);
          setCanAssignMembers(true);
        }
      })
      .catch((err) => console.error("Lỗi tải thành viên phụ trách:", err));
  }, []);

  const openAddModal = () => {
    setEditingType(null);
    setFormData({
      code: "",
      name: "",
      description: "",
      processingDays: 1,
      fee: 0,
      requiredDocsText: "",
      templateNote: "",
      managerIds: [],
      isActive: true,
      order: types.length + 1,
    });
    setModalError("");
    setIsOpenModal(true);
  };

  const openEditModal = (t: CertTypeItem) => {
    setEditingType(t);
    setFormData({
      code: t.code,
      name: t.name,
      description: t.description || "",
      processingDays: t.processingDays,
      fee: t.fee,
      requiredDocsText: (t.requiredDocsList || []).join("\n"),
      templateNote: t.templateNote || "",
      managerIds: (t.managers || []).map((member) => member.id),
      isActive: t.isActive,
      order: t.order || 0,
    });
    setModalError("");
    setIsOpenModal(true);
  };

  const handleDeleteType = async (id: string, name: string) => {
    if (!confirm(`Bạn có chắc muốn xóa loại giấy "${name}"?`)) return;

    try {
      const res = await fetch(`/api/admin/certificate-types/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        fetchTypes();
      } else {
        alert(data.error || "Xóa thất bại");
      }
    } catch {
      alert("Lỗi kết nối khi xóa");
    }
  };

  const handleSaveType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.code || !formData.name) {
      setModalError("Mã loại giấy và Tên loại giấy là bắt buộc");
      return;
    }

    setModalLoading(true);
    setModalError("");

    const docsArray = formData.requiredDocsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const url = editingType
        ? `/api/admin/certificate-types/${editingType.id}`
        : "/api/admin/certificate-types";
      const method = editingType ? "PUT" : "POST";
      const { managerIds, ...typeFormData } = formData;
      const payload = {
        ...typeFormData,
        ...(canAssignMembers ? { managerIds } : {}),
        requiredDocsList: docsArray,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setModalError(data.error || "Lưu loại giấy thất bại");
      } else {
        setIsOpenModal(false);
        fetchTypes();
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
            Quản Lý Danh Mục Loại Giấy
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Cấu hình thời hạn xử lý, mức phí và danh sách các giấy tờ minh chứng bắt buộc nộp kèm.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center gap-2 transition-all hover:scale-105"
        >
          <Plus className="w-4 h-4" /> Thêm Loại giấy mới
        </button>
      </div>

      {/* Grid of Certificate Types */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <span className="text-sm">Đang tải danh mục...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {types.map((t) => (
            <div
              key={t.id}
              className={`bg-white p-6 rounded-2xl border transition-all flex flex-col justify-between ${
                t.isActive
                  ? "border-slate-200 shadow-2xs hover:shadow-md"
                  : "border-slate-200 opacity-60 bg-slate-50"
              }`}
            >
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg">
                      {t.code}
                    </span>
                    {!t.isActive && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                        Đang ẩn
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(t)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Sửa loại giấy"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteType(t.id, t.name)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Xóa loại giấy"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-slate-900 text-base leading-snug">{t.name}</h3>

                {t.description && (
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {t.description}
                  </p>
                )}

                {t.managers && (
                  <p className="text-xs text-slate-500">
                    Thành viên phụ trách: {t.managers.length
                      ? t.managers.map((member) => member.fullName).join(", ")
                      : "Chưa phân công"}
                  </p>
                )}

                <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-600" /> Thời gian xử lý:
                    </span>
                    <strong className="text-slate-900">{t.processingDays} ngày làm việc</strong>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span>Lệ phí:</span>
                    <strong className="text-emerald-700">
                      {t.fee === 0 ? "Miễn phí" : `${t.fee.toLocaleString("vi-VN")} đ`}
                    </strong>
                  </div>

                  {t.requiredDocsList && t.requiredDocsList.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-[11px] font-bold text-amber-800 block mb-1">
                        Yêu cầu nộp kèm ({t.requiredDocsList.length} giấy tờ):
                      </span>
                      <ul className="list-disc pl-4 text-[11px] text-slate-500 space-y-0.5">
                        {t.requiredDocsList.map((doc, idx) => (
                          <li key={idx} className="line-clamp-1">
                            {doc}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Đơn đã tiếp nhận:</span>
                <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-lg">
                  {t._count?.requests || 0} hồ sơ
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Add / Edit Type */}
      {isOpenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="font-bold text-base">
                {editingType ? "Chỉnh sửa Loại giấy" : "Thêm Loại giấy mới"}
              </h3>
              <button
                onClick={() => setIsOpenModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveType} className="p-6 space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mã loại giấy <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="VD: GXN_NVQS, GXN_SV..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold uppercase text-slate-900 bg-white placeholder:text-slate-400"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Thời gian giải quyết (ngày)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={formData.processingDays}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        processingDays: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white"
                    required
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tên đầy đủ của loại giấy <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="VD: Giấy xác nhận tạm hoãn Nghĩa vụ Quân sự"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold text-slate-900 bg-white placeholder:text-slate-400"
                    required
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mô tả / Hướng dẫn mục đích
                  </label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Mục đích sử dụng, căn cứ pháp lý hoặc hướng dẫn..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400"
                  />
                </div>

                {canAssignMembers && (
                  <fieldset className="col-span-2">
                    <legend className="block text-xs font-semibold text-slate-700 mb-2">
                      Thành viên được nhận hồ sơ
                    </legend>
                    {members.length ? (
                      <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-300 divide-y divide-slate-100">
                        {members.map((member) => (
                          <label
                            key={member.id}
                            className="flex items-center gap-2 px-3 py-2 text-xs text-slate-700 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={formData.managerIds.includes(member.id)}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  managerIds: e.target.checked
                                    ? [...formData.managerIds, member.id]
                                    : formData.managerIds.filter((id) => id !== member.id),
                                })
                              }
                              className="h-4 w-4 rounded border-slate-300 text-blue-600"
                            />
                            <span className="font-medium">{member.fullName}</span>
                            <span className="text-slate-400">({member.username})</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs text-slate-500">
                        Chưa có thành viên MANAGER đang hoạt động.
                      </p>
                    )}
                  </fieldset>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lệ phí (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={formData.fee}
                    onChange={(e) =>
                      setFormData({ ...formData, fee: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trạng thái hiển thị
                  </label>
                  <select
                    value={formData.isActive ? "true" : "false"}
                    onChange={(e) =>
                      setFormData({ ...formData, isActive: e.target.value === "true" })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium"
                  >
                    <option value="true">Hiển thị cho sinh viên đăng ký</option>
                    <option value="false">Tạm ẩn (Ngừng cung cấp)</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Danh sách giấy tờ yêu cầu nộp kèm (Mỗi dòng một loại giấy tờ)
                  </label>
                  <textarea
                    rows={3}
                    value={formData.requiredDocsText}
                    onChange={(e) =>
                      setFormData({ ...formData, requiredDocsText: e.target.value })
                    }
                    placeholder={`Ảnh chụp Căn cước công dân mặt trước & sau\nMẫu giấy xác nhận của địa phương\nLệnh gọi khám sức khỏe NVQS`}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white placeholder:text-slate-400"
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
                  Lưu loại giấy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
