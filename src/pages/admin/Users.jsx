import { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Search, Plus, Edit, Trash2, Ban, CheckCircle, Download, Users as UsersIcon, RefreshCw } from 'lucide-react';
import { PageHeader, Button, ConfirmDialog, StatusBadge } from '../../components/common';
import { adminService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';

export default function AdminUsers() {
  const dispatch = useDispatch();
  const currentUser = useSelector((s) => s.auth.user);
  const [isLoading, setIsLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, type: null, target: null });

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getUsers();
      if (res.success) setUsers(res.data);
      else dispatch(showToast({ type: 'error', message: 'Không thể tải danh sách người dùng' }));
    } catch {
      dispatch(showToast({ type: 'error', message: 'Lỗi kết nối, vui lòng thử lại' }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const stats = useMemo(
    () => ({
      total: users.length,
      active: users.filter((u) => u.status === 'active').length,
      banned: users.filter((u) => u.status === 'banned').length,
      partners: users.filter((u) => u.role === 'partner').length,
    }),
    [users]
  );

  const filteredUsers = useMemo(
    () =>
      users.filter((u) => {
        const matchSearch =
          !searchTerm ||
          u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          u.phone?.includes(searchTerm);
        const matchRole = roleFilter === 'all' || u.role === roleFilter;
        const matchStatus = statusFilter === 'all' || u.status === statusFilter;
        return matchSearch && matchRole && matchStatus;
      }),
    [users, searchTerm, roleFilter, statusFilter]
  );

  const toggleSelect = (id) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const toggleSelectAll = () =>
    setSelectedIds((prev) =>
      prev.length === filteredUsers.length ? [] : filteredUsers.map((u) => u.id)
    );

  const handleEdit = (user) => {
    setEditingUser({ ...user });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editingUser) return;
    try {
      // Dùng updateUser (PUT) để lưu toàn bộ các trường name/email/phone/role/status
      // thay vì chỉ update status như trước
      const res = await adminService.updateUser(editingUser.id, {
        name: editingUser.name,
        email: editingUser.email,
        phone: editingUser.phone,
        role: editingUser.role,
        status: editingUser.status,
      });
      if (res.success) {
        const updatedUser = res.data || editingUser;
        setUsers(users.map((u) => (u.id === editingUser.id ? updatedUser : u)));
        dispatch(showToast({ type: 'success', message: 'Cập nhật người dùng thành công' }));
        setShowEditModal(false);
        setEditingUser(null);
      } else {
        dispatch(showToast({ type: 'error', message: res.error || 'Cập nhật thất bại' }));
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Cập nhật thất bại: ' + (e?.message || 'lỗi không xác định') }));
    }
  };

  const handleAction = (type, target) => setConfirmDialog({ open: true, type, target });

  const executeAction = async () => {
    const { type, target } = confirmDialog;
    try {
      if (type === 'delete' && target) {
        await adminService.deleteUser(target.id);
        setUsers((prev) => prev.filter((u) => u.id !== target.id));
        dispatch(showToast({ type: 'success', message: `Đã xóa ${target.name}` }));
      } else if (type === 'ban' && target) {
        const newStatus = target.status === 'banned' ? 'active' : 'banned';
        await adminService.updateUserStatus(target.id, newStatus);
        setUsers((prev) =>
          prev.map((u) => (u.id === target.id ? { ...u, status: newStatus } : u))
        );
        dispatch(showToast({ type: 'success', message: newStatus === 'banned' ? 'Đã cấm người dùng' : 'Đã bỏ cấm' }));
      } else if (type === 'bulkDelete') {
        await Promise.all(selectedIds.map((id) => adminService.deleteUser(id)));
        setUsers((prev) => prev.filter((u) => !selectedIds.includes(u.id)));
        dispatch(showToast({ type: 'success', message: `Đã xóa ${selectedIds.length} người dùng` }));
        setSelectedIds([]);
      } else if (type === 'bulkBan') {
        await Promise.all(selectedIds.map((id) => adminService.updateUserStatus(id, 'banned')));
        setUsers((prev) =>
          prev.map((u) => (selectedIds.includes(u.id) ? { ...u, status: 'banned' } : u))
        );
        dispatch(showToast({ type: 'success', message: `Đã cấm ${selectedIds.length} người dùng` }));
        setSelectedIds([]);
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Thao tác thất bại' }));
    }
    setConfirmDialog({ open: false, type: null, target: null });
  };

  const handleExport = () => {
    const csv = [
      ['ID', 'Tên', 'Email', 'SĐT', 'Vai trò', 'Trạng thái'],
      ...filteredUsers.map((u) => [u.id, u.name, u.email, u.phone, u.role, u.status]),
    ]
      .map((row) => row.join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `users_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A68FF]" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Người dùng"
        subtitle={`${users.length} người dùng trong hệ thống · Xin chào ${currentUser?.name || 'Admin'}`}
        actions={
          <div className="flex gap-2">
            <Button onClick={fetchUsers} className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50">
              <RefreshCw size={18} /> Làm mới
            </Button>
            <Button onClick={handleExport} className="bg-white border border-gray-200 text-gray-700 hover:bg-gray-50">
              <Download size={18} /> Xuất CSV
            </Button>
            <Button className="bg-[#0A68FF]">
              <Plus size={18} /> Thêm người dùng
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Tổng cộng', value: stats.total, color: 'from-blue-500 to-blue-600', icon: UsersIcon },
          { label: 'Đang hoạt động', value: stats.active, color: 'from-green-500 to-green-600', icon: CheckCircle },
          { label: 'Bị cấm', value: stats.banned, color: 'from-red-500 to-red-600', icon: Ban },
          { label: 'Đối tác', value: stats.partners, color: 'from-orange-500 to-orange-600', icon: UsersIcon },
        ].map((s, i) => (
          <div key={i} className={`bg-gradient-to-br ${s.color} text-white rounded-xl p-4`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">{s.label}</p>
                <p className="text-2xl font-bold mt-1">{s.value}</p>
              </div>
              <s.icon size={32} className="opacity-50" />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Tìm theo tên, email, SĐT..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="user">Người dùng</option>
            <option value="partner">Đối tác</option>
            <option value="admin">Admin</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="banned">Bị cấm</option>
            <option value="inactive">Khóa</option>
          </select>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-[#0A68FF] text-white rounded-xl p-3 flex items-center justify-between"
        >
          <span className="text-sm font-medium">Đã chọn {selectedIds.length} người dùng</span>
          <div className="flex gap-2">
            <button
              onClick={() => handleAction('bulkBan', null)}
              className="px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm flex items-center gap-1"
            >
              <Ban size={16} /> Cấm hết
            </button>
            <button
              onClick={() => handleAction('bulkDelete', null)}
              className="px-3 py-1.5 bg-red-500 hover:bg-red-600 rounded-lg text-sm flex items-center gap-1"
            >
              <Trash2 size={16} /> Xóa hết
            </button>
          </div>
        </motion.div>
      )}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 w-12">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === filteredUsers.length && filteredUsers.length > 0}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 text-[#0A68FF] rounded"
                  />
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Người dùng</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Email</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Số điện thoại</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">Vai trò</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600">Trạng thái</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredUsers.map((user) => (
                <tr key={user.id} className={`hover:bg-gray-50 ${selectedIds.includes(user.id) ? 'bg-blue-50/50' : ''}`}>
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(user.id)}
                      onChange={() => toggleSelect(user.id)}
                      className="w-4 h-4 text-[#0A68FF] rounded"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=0A68FF&color=fff`}
                        alt={user.name}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <span className="font-medium text-gray-900">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{user.email}</td>
                  <td className="px-6 py-4 text-gray-600">{user.phone}</td>
                  <td className="px-6 py-4 text-center">
                    <StatusBadge
                      status={user.role === 'admin' ? 'admin' : user.role === 'partner' ? 'partner' : 'user'}
                      label={user.role === 'admin' ? 'Admin' : user.role === 'partner' ? 'Đối tác' : 'Người dùng'}
                    />
                  </td>
                  <td className="px-6 py-4 text-center">
                    <StatusBadge
                      status={user.status}
                      label={user.status === 'active' ? 'Hoạt động' : user.status === 'banned' ? 'Bị cấm' : 'Khóa'}
                    />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleEdit(user)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Chỉnh sửa"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleAction('ban', user)}
                        className={`p-2 rounded-lg transition-colors ${
                          user.status === 'banned'
                            ? 'text-green-600 hover:bg-green-50'
                            : 'text-orange-600 hover:bg-orange-50'
                        }`}
                        title={user.status === 'banned' ? 'Bỏ cấm' : 'Cấm'}
                      >
                        {user.status === 'banned' ? <CheckCircle size={18} /> : <Ban size={18} />}
                      </button>
                      <button
                        onClick={() => handleAction('delete', user)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Xóa"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredUsers.length === 0 && (
          <div className="p-12 text-center text-gray-500">Không tìm thấy người dùng nào</div>
        )}
      </div>

      {showEditModal && editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-xl font-bold text-gray-900 mb-4">Chỉnh sửa người dùng</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Họ tên</label>
                <input
                  type="text"
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                <input
                  type="text"
                  value={editingUser.phone}
                  onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Vai trò</label>
                <select
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                >
                  <option value="user">Người dùng</option>
                  <option value="partner">Đối tác</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                <select
                  value={editingUser.status}
                  onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                >
                  <option value="active">Hoạt động</option>
                  <option value="banned">Bị cấm</option>
                  <option value="inactive">Khóa</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setEditingUser(null);
                }}
                className="px-4 py-2.5 text-gray-700 hover:bg-gray-100 rounded-xl"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-4 py-2.5 bg-[#0A68FF] text-white rounded-xl hover:bg-[#0052CC]"
              >
                Lưu thay đổi
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmDialog.open}
        onClose={() => setConfirmDialog({ open: false, type: null, target: null })}
        onConfirm={executeAction}
        title={
          confirmDialog.type === 'delete'
            ? 'Xóa người dùng'
            : confirmDialog.type === 'ban'
            ? confirmDialog.target?.status === 'banned'
              ? 'Bỏ cấm người dùng'
              : 'Cấm người dùng'
            : confirmDialog.type === 'bulkDelete'
            ? `Xóa ${selectedIds.length} người dùng`
            : `Cấm ${selectedIds.length} người dùng`
        }
        message={
          confirmDialog.type === 'delete'
            ? `Bạn có chắc muốn xóa "${confirmDialog.target?.name}"?`
            : confirmDialog.type === 'ban'
            ? `Thay đổi trạng thái của "${confirmDialog.target?.name}"?`
            : 'Hành động này không thể hoàn tác.'
        }
        variant={confirmDialog.type?.includes('Delete') ? 'danger' : 'warning'}
        confirmText={confirmDialog.type?.includes('Delete') ? 'Xóa' : 'Xác nhận'}
      />
    </motion.div>
  );
}