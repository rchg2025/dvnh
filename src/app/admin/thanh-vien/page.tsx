"use client";

import { useState, useEffect } from "react";
import {
  Users,
  Shield,
  ShieldCheck,
  ShieldAlert,
  UserPlus,
  KeyRound,
  Edit,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  X,
  Search,
  Lock,
  UserCheck,
  Eye,
  EyeOff,
  Mail,
} from "lucide-react";

interface AdminUser {
  id: string;
  username: string;
  fullName: string;
  email?: string;
  role: "ADMIN" | "MANAGER";
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [currentUsername, setCurrentUsername] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModalPassword, setShowModalPassword] = useState(false);

  // Modal Thêm / Sửa
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [formData, setFormData] = useState({
    username: "",
    fullName: "",
    email: "",
    password: "",
    role: "MANAGER" as "ADMIN" | "MANAGER",
    active: true,
  });
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");
  const [modalSuccess, setModalSuccess] = useState("");

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const [resUsers, resMe] = await Promise.all([
        fetch("/api/admin/users"),
        fetch("/api/admin/me"),
      ]);

      const dataUsers = await resUsers.json();
      const dataMe = await resMe.json();

      if (dataUsers.success) {
        setUsers(dataUsers.users || []);
      }
      if (dataMe.authenticated && dataMe.user) {
        setCurrentUsername(dataMe.user.username);
      }
    } catch (err) {
      console.error("Lỗi tải danh sách thành viên:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openAddModal = () => {
    setEditingUser(null);
    setShowModalPassword(false);
    setFormData({
      username: "",
      fullName: "",
      email: "",
      password: "",
      role: "MANAGER",
      active: true,
    });
    setModalError("");
    setModalSuccess("");
    setIsModalOpen(true);
  };

  const openEditModal = (user: AdminUser) => {
    setEditingUser(user);
    setShowModalPassword(false);
    setFormData({
      username: user.username,
      fullName: user.fullName,
      email: user.email || "",
      password: "",
      role: user.role,
      active: user.active,
    });
    setModalError("");
    setModalSuccess("");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalLoading(true);
    setModalError("");
    setModalSuccess("");

    try {
      if (editingUser) {
        // Cập nhật
        const res = await fetch(`/api/admin/users/${editingUser.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: formData.fullName,
            email: formData.email,
            role: formData.role,
            active: formData.active,
            ...(formData.password.trim() ? { password: formData.password.trim() } : {}),
          }),
        });

        const data = await res.json();
        if (data.success) {
          setModalSuccess("Cập nhật thông tin thành viên thành công!");
          setTimeout(() => {
            setIsModalOpen(false);
            fetchUsers();
          }, 800);
        } else {
          setModalError(data.error || "Cập nhật thất bại");
        }
      } else {
        // Tạo mới
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });

        const data = await res.json();
        if (data.success) {
          setModalSuccess("Tạo tài khoản thành viên mới thành công!");
          setTimeout(() => {
            setIsModalOpen(false);
            fetchUsers();
          }, 800);
        } else {
          setModalError(data.error || "Tạo tài khoản thất bại");
        }
      }
    } catch {
      setModalError("Lỗi kết nối máy chủ");
    } finally {
      setModalLoading(false);
    }
  };

  const handleDelete = async (user: AdminUser) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa tài khoản "${user.username}" (${user.fullName}) khỏi hệ thống?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        alert(data.message || "Đã xóa tài khoản thành công!");
        fetchUsers();
      } else {
        alert(data.error || "Không thể xóa tài khoản này");
      }
    } catch {
      alert("Lỗi kết nối khi xóa tài khoản");
    }
  };

  const handleToggleActive = async (user: AdminUser) => {
    const nextStatus = !user.active;
    const actionText = nextStatus ? "mở khóa" : "tạm khóa";
    if (!confirm(`Bạn có chắc muốn ${actionText} tài khoản "${user.username}"?`)) return;

    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        fetchUsers();
      } else {
        alert(data.error || "Cập nhật trạng thái thất bại");
      }
    } catch {
      alert("Lỗi kết nối máy chủ");
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return u.username.toLowerCase().includes(q) || u.fullName.toLowerCase().includes(q);
  });

  const countAdmin = users.filter((u) => u.role === "ADMIN").length;
  const countManager = users.filter((u) => u.role === "MANAGER").length;
  const countActive = users.filter((u) => u.active).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Quản Lý Thành Viên & Phân Quyền
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Cấp tài khoản và phân quyền quản trị cho cán bộ (Admin toàn quyền, Manager xử lý hồ sơ & danh mục).
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center gap-2 transition-all hover:scale-105 shrink-0"
        >
          <UserPlus className="w-4 h-4" /> Thêm thành viên mới
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-slate-500 block">Tổng số tài khoản</span>
          <div className="text-2xl font-black text-slate-900 mt-1">{users.length}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Thành viên hệ thống</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-purple-600 block">Quản trị viên (ADMIN)</span>
          <div className="text-2xl font-black text-purple-700 mt-1">{countAdmin}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Toàn quyền hệ thống</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-blue-600 block">Cán bộ Quản lý (MANAGER)</span>
          <div className="text-2xl font-black text-blue-700 mt-1">{countManager}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Xử lý hồ sơ nghiệp vụ</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs font-semibold text-emerald-600 block">Đang hoạt động</span>
          <div className="text-2xl font-black text-emerald-700 mt-1">{countActive}</div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Tài khoản khả dụng</span>
        </div>
      </div>

      {/* Role explanation alert */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-purple-50/80 rounded-2xl border border-purple-200 text-xs text-purple-950 space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-purple-900 text-sm">
            <ShieldCheck className="w-4 h-4 text-purple-700" /> Vai trò ADMIN (Quản trị viên cấp cao)
          </div>
          <p className="text-purple-800 leading-relaxed">
            Có <strong>toàn quyền cao nhất</strong>: Xem & duyệt hồ sơ, làm thẻ SV, quản lý Sinh viên / Lớp / Khoa / Loại giấy, <strong>Cài đặt hệ thống & cấu hình Google Drive / SMTP Gmail</strong>, và <strong>Quản lý cấp tài khoản thành viên</strong>.
          </p>
        </div>

        <div className="p-4 bg-blue-50/80 rounded-2xl border border-blue-200 text-xs text-blue-950 space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-blue-900 text-sm">
            <Shield className="w-4 h-4 text-blue-700" /> Vai trò MANAGER (Cán bộ quản lý nghiệp vụ)
          </div>
          <p className="text-blue-800 leading-relaxed">
            Phục vụ công tác thường nhật: Xem, duyệt và cấp Giấy xác nhận, quản lý và in Thẻ sinh viên, quản lý Sinh viên, Lớp học, Khoa, Loại giấy. <strong>KHÔNG hiển thị và không thể truy cập menu Cài đặt & Google Drive</strong> hay Quản lý thành viên.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Tìm theo Tên đăng nhập hoặc Họ và tên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-500 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="text-sm">Đang tải danh sách thành viên...</span>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-sm">
            Không tìm thấy thành viên nào phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-xs">
                <tr>
                  <th className="py-3 px-4">Tài khoản</th>
                  <th className="py-3 px-4">Họ và tên</th>
                  <th className="py-3 px-4">Email nhận OTP</th>
                  <th className="py-3 px-4">Vai trò</th>
                  <th className="py-3 px-4">Quyền hạn truy cập</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Ngày tạo</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const isCurrent = u.username === currentUsername;
                  const isRoot = u.username === "admin";

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span>{u.username}</span>
                          {isCurrent && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                              Bạn
                            </span>
                          )}
                          {isRoot && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700">
                              Root
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-slate-800 whitespace-nowrap">
                        {u.fullName}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {u.email ? (
                          <span className="font-mono text-slate-700">{u.email}</span>
                        ) : (
                          <span className="text-slate-400 italic">Chưa liên kết</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {u.role === "ADMIN" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
                            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                            ADMIN (Toàn quyền)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                            <Shield className="w-3.5 h-3.5 text-blue-600" />
                            MANAGER (Quản lý)
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {u.role === "ADMIN" ? (
                          <span className="text-purple-700 font-medium">
                            Toàn quyền + Cài đặt Drive + Phân quyền
                          </span>
                        ) : (
                          <span className="text-slate-500">
                            Xử lý hồ sơ, thẻ SV, SV, Lớp, Khoa (Ẩn Cài đặt)
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {u.active ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Hoạt động
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3.5 h-3.5" /> Đã khóa
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(u.createdAt).toLocaleDateString("vi-VN")}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(u)}
                            className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Sửa thông tin / Đổi mật khẩu"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {!isCurrent && !isRoot && (
                            <>
                              <button
                                onClick={() => handleToggleActive(u)}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  u.active
                                    ? "text-amber-600 hover:bg-amber-50"
                                    : "text-emerald-600 hover:bg-emerald-50"
                                }`}
                                title={u.active ? "Tạm khóa tài khoản" : "Mở khóa tài khoản"}
                              >
                                <Lock className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => handleDelete(u)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Xóa tài khoản"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= MODAL: ADD / EDIT USER ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <h3 className="font-bold text-base flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-blue-400" />
                {editingUser ? `Chỉnh sửa: ${editingUser.username}` : "Thêm thành viên mới"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên đăng nhập <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase() })}
                  disabled={!!editingUser}
                  placeholder="VD: cbql01, lethithuy..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 font-mono font-bold focus:ring-2 focus:ring-blue-500 focus:outline-hidden disabled:bg-slate-100 disabled:text-slate-500"
                  required
                />
                {!editingUser && (
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Viết thường không dấu, dùng để đăng nhập hệ thống.
                  </span>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên cán bộ <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="VD: Lê Thị Thúy"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email nhận OTP / Đặt lại mật khẩu
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="VD: canbo@nsgpc.edu.vn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Dùng để nhận mã OTP khi quên mật khẩu đăng nhập cổng Quản trị.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {editingUser ? "Mật khẩu mới (Để trống nếu không đổi)" : "Mật khẩu đăng nhập"}{" "}
                  {!editingUser && <span className="text-rose-500">*</span>}
                </label>
                <div className="relative">
                  <input
                    type={showModalPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder={editingUser ? "Nhập mật khẩu mới nếu muốn đổi..." : "Tối thiểu 6 ký tự"}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                    required={!editingUser}
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword(!showModalPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showModalPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phân quyền vai trò <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label
                    className={`p-3 rounded-xl border cursor-pointer flex flex-col gap-1 transition-all ${
                      formData.role === "MANAGER"
                        ? "border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="role"
                        value="MANAGER"
                        checked={formData.role === "MANAGER"}
                        onChange={() => setFormData({ ...formData, role: "MANAGER" })}
                        className="text-blue-600"
                      />
                      <span className="font-bold text-xs text-blue-900">MANAGER</span>
                    </div>
                    <span className="text-[11px] text-slate-500 pl-5">
                      Xử lý hồ sơ, thẻ SV (Không có Cài đặt & Drive)
                    </span>
                  </label>

                  <label
                    className={`p-3 rounded-xl border cursor-pointer flex flex-col gap-1 transition-all ${
                      formData.role === "ADMIN"
                        ? "border-purple-600 bg-purple-50/60 ring-2 ring-purple-500/20"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="role"
                        value="ADMIN"
                        checked={formData.role === "ADMIN"}
                        onChange={() => setFormData({ ...formData, role: "ADMIN" })}
                        className="text-purple-600"
                      />
                      <span className="font-bold text-xs text-purple-900">ADMIN</span>
                    </div>
                    <span className="text-[11px] text-slate-500 pl-5">
                      Toàn quyền hệ thống + Cài đặt + Cấp tài khoản
                    </span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Trạng thái tài khoản
                </label>
                <select
                  value={formData.active ? "true" : "false"}
                  onChange={(e) => setFormData({ ...formData, active: e.target.value === "true" })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                >
                  <option value="true">Đang hoạt động (Cho phép đăng nhập)</option>
                  <option value="false">Tạm khóa (Ngăn đăng nhập)</option>
                </select>
              </div>

              {modalError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              {modalSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{modalSuccess}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md flex items-center gap-1.5 disabled:opacity-50"
                >
                  {modalLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingUser ? "Lưu thay đổi" : "Tạo tài khoản"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
