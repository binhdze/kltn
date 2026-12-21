import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, Shield, Save, User as UserIcon, Globe, Lock, Image as ImageIcon,
  Plus, Trash2, Edit2, CreditCard, Eye, EyeOff, X, Check, Loader2,
} from 'lucide-react';
import { PageHeader, Button, ConfirmDialog } from '../../components/common';
import { adminService, userService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';

const TABS = [
  { key: 'profile', label: 'Hồ sơ', icon: UserIcon },
  { key: 'general', label: 'Website', icon: Globe },
  { key: 'hero', label: 'Banner trang chủ', icon: ImageIcon },
  { key: 'payment', label: 'Thanh toán', icon: CreditCard },
  { key: 'notifications', label: 'Thông báo', icon: Bell },
  { key: 'security', label: 'Bảo mật', icon: Shield },
];

const EMPTY_SLIDE = {
  id: null,
  image: '',
  title: '',
  subtitle: '',
  link: '',
  active: true,
};

export default function AdminSettings() {
  const dispatch = useDispatch();
  const currentUser = useSelector((s) => s.auth.user);

  const [activeTab, setActiveTab] = useState('profile');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [profile, setProfile] = useState({ name: '', email: '', phone: '' });
  const [general, setGeneral] = useState(null);
  const [hero, setHero] = useState({ slides: [] });
  const [payment, setPayment] = useState(null);
  const [notifications, setNotifications] = useState(null);
  const [security, setSecurity] = useState(null);

  const [editingSlide, setEditingSlide] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Load everything
  const loadAll = async () => {
    setIsLoading(true);
    try {
      const [profileRes, settingsRes] = await Promise.all([
        userService.getProfile().catch(() => null),
        adminService.getSettings(),
      ]);
      if (profileRes?.success) {
        setProfile({
          name: profileRes.data.name || currentUser?.name || '',
          email: profileRes.data.email || currentUser?.email || '',
          phone: profileRes.data.phone || '',
        });
      } else {
        setProfile({
          name: currentUser?.name || '',
          email: currentUser?.email || '',
          phone: currentUser?.phone || '',
        });
      }

      // getData() đã unwrap → settingsRes chính là { general, hero, payment, ... }
      if (settingsRes && typeof settingsRes === 'object') {
        const s = settingsRes;
        setGeneral(s.general);
        setHero(s.hero || { slides: [] });
        setPayment(s.payment);
        setNotifications(s.notifications);
        setSecurity(s.security);
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Lỗi tải cài đặt' }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Save section
  const handleSave = async (section) => {
    setIsSaving(true);
    try {
      if (section === 'profile') {
        await userService.updateProfile(profile);
        dispatch(showToast({ type: 'success', message: 'Đã lưu hồ sơ' }));
      } else {
        const payload = {};
        payload[section] =
          section === 'hero' ? hero : section === 'general' ? general :
          section === 'payment' ? payment : section === 'notifications' ? notifications :
          security;
        const res = await adminService.updateSettings(payload);
        if (res.success) {
          // Reload section
          if (section === 'general') setGeneral(res.data.general);
          if (section === 'hero') setHero(res.data.hero);
          if (section === 'payment') setPayment(res.data.payment);
          if (section === 'notifications') setNotifications(res.data.notifications);
          if (section === 'security') setSecurity(res.data.security);
          dispatch(showToast({ type: 'success', message: 'Đã lưu cài đặt' }));
        }
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Lưu thất bại' }));
    } finally {
      setIsSaving(false);
    }
  };

  // Hero slide handlers
  const addSlide = () => setEditingSlide({ ...EMPTY_SLIDE });
  const editSlide = (s) => setEditingSlide({ ...s });
  const saveSlide = async () => {
    if (!editingSlide) return;
    if (!editingSlide.image || !editingSlide.title) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng nhập ảnh và tiêu đề' }));
      return;
    }
    let slides = [...hero.slides];
    if (editingSlide.id) {
      slides = slides.map((s) => (s.id === editingSlide.id ? editingSlide : s));
    } else {
      editingSlide.id = Date.now();
      slides.push(editingSlide);
    }
    const newHero = { ...hero, slides };
    setHero(newHero);
    setEditingSlide(null);
    // Auto-save hero
    try {
      await adminService.updateSettings({ hero: newHero });
      dispatch(showToast({ type: 'success', message: 'Đã lưu slide' }));
    } catch {
      dispatch(showToast({ type: 'error', message: 'Lưu slide thất bại' }));
    }
  };
  const deleteSlide = async (id) => {
    const slides = hero.slides.filter((s) => s.id !== id);
    const newHero = { ...hero, slides };
    setHero(newHero);
    try {
      await adminService.updateSettings({ hero: newHero });
      dispatch(showToast({ type: 'success', message: 'Đã xóa slide' }));
    } catch {
      dispatch(showToast({ type: 'error', message: 'Xóa thất bại' }));
    }
  };
  const toggleSlideActive = async (s) => {
    const slides = hero.slides.map((x) =>
      x.id === s.id ? { ...x, active: !x.active } : x
    );
    const newHero = { ...hero, slides };
    setHero(newHero);
    await adminService.updateSettings({ hero: newHero });
  };

  // Reset to default
  const handleReset = async () => {
    localStorage.removeItem('vintravel:site_settings');
    setConfirmReset(false);
    await loadAll();
    dispatch(showToast({ type: 'info', message: 'Đã khôi phục cài đặt mặc định' }));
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
        title="Cài đặt hệ thống"
        subtitle={`Quản lý toàn bộ cấu hình website · ${currentUser?.name || 'Admin'}`}
        actions={
          <Button
            onClick={() => setConfirmReset(true)}
            variant="outline"
            size="sm"
          >
            Khôi phục mặc định
          </Button>
        }
      />

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {/* Tabs */}
        <div className="border-b px-2 overflow-x-auto">
          <div className="flex gap-1 min-w-max">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 py-3 px-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'border-[#0A68FF] text-[#0A68FF]'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon size={16} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {/* ==== PROFILE ==== */}
          {activeTab === 'profile' && (
            <div className="space-y-4 max-w-lg">
              <Field
                label="Họ tên"
                value={profile.name}
                onChange={(v) => setProfile({ ...profile, name: v })}
              />
              <Field
                label="Email"
                type="email"
                value={profile.email}
                onChange={(v) => setProfile({ ...profile, email: v })}
              />
              <Field
                label="Số điện thoại"
                type="tel"
                value={profile.phone}
                onChange={(v) => setProfile({ ...profile, phone: v })}
              />
              <SaveBtn loading={isSaving} onClick={() => handleSave('profile')} />
            </div>
          )}

          {/* ==== GENERAL (Website) ==== */}
          {activeTab === 'general' && general && (
            <div className="space-y-4 max-w-2xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field
                  label="Tên website"
                  value={general.siteName}
                  onChange={(v) => setGeneral({ ...general, siteName: v })}
                />
                <Field
                  label="Logo (chữ cái)"
                  value={general.logoText}
                  onChange={(v) => setGeneral({ ...general, logoText: v })}
                  maxLength={2}
                />
                <Field
                  label="Email hỗ trợ"
                  type="email"
                  value={general.supportEmail}
                  onChange={(v) => setGeneral({ ...general, supportEmail: v })}
                />
                <Field
                  label="Hotline"
                  value={general.hotline}
                  onChange={(v) => setGeneral({ ...general, hotline: v })}
                />
                <Field
                  label="Địa chỉ"
                  value={general.address}
                  onChange={(v) => setGeneral({ ...general, address: v })}
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Múi giờ</label>
                  <select
                    value={general.timezone}
                    onChange={(e) => setGeneral({ ...general, timezone: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  >
                    <option value="GMT+7">GMT+7 (Việt Nam)</option>
                    <option value="GMT+8">GMT+8 (Singapore)</option>
                    <option value="GMT+9">GMT+9 (Hàn Quốc)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tiền tệ</label>
                  <select
                    value={general.currency}
                    onChange={(e) => setGeneral({ ...general, currency: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  >
                    <option value="VND">VND - Việt Nam Đồng</option>
                    <option value="USD">USD - Đô la Mỹ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ngôn ngữ</label>
                  <select
                    value={general.language}
                    onChange={(e) => setGeneral({ ...general, language: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  >
                    <option value="vi">Tiếng Việt</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>
              <Field
                label="Mô tả website (SEO)"
                value={general.description}
                onChange={(v) => setGeneral({ ...general, description: v })}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t">
                <Field
                  label="Facebook URL"
                  value={general.facebook}
                  onChange={(v) => setGeneral({ ...general, facebook: v })}
                />
                <Field
                  label="YouTube URL"
                  value={general.youtube}
                  onChange={(v) => setGeneral({ ...general, youtube: v })}
                />
                <Field
                  label="TikTok URL"
                  value={general.tiktok}
                  onChange={(v) => setGeneral({ ...general, tiktok: v })}
                />
                <Field
                  label="Zalo URL"
                  value={general.zalo}
                  onChange={(v) => setGeneral({ ...general, zalo: v })}
                />
              </div>
              <SaveBtn loading={isSaving} onClick={() => handleSave('general')} />
            </div>
          )}

          {/* ==== HERO BANNER ==== */}
          {activeTab === 'hero' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">
                    Quản lý slide banner hiển thị trên trang chủ. Thay đổi sẽ áp dụng ngay cho người dùng.
                  </p>
                </div>
                <Button onClick={addSlide} className="bg-[#0A68FF]">
                  <Plus size={16} /> Thêm slide
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {hero.slides.map((s) => (
                  <div
                    key={s.id}
                    className="border border-gray-200 rounded-xl overflow-hidden bg-white"
                  >
                    <div className="relative aspect-video bg-gray-100">
                      <img
                        src={s.image}
                        alt={s.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL;
                        }}
                      />
                      <div className="absolute top-2 right-2 flex gap-1">
                        <button
                          onClick={() => toggleSlideActive(s)}
                          className={`p-1.5 rounded-lg text-xs ${
                            s.active
                              ? 'bg-green-500 text-white'
                              : 'bg-gray-500 text-white'
                          }`}
                          title={s.active ? 'Đang hiển thị' : 'Đã ẩn'}
                        >
                          {s.active ? <Eye size={12} /> : <EyeOff size={12} />}
                        </button>
                      </div>
                    </div>
                    <div className="p-3 space-y-2">
                      <h4 className="font-bold text-gray-900 text-sm line-clamp-1">
                        {s.title}
                      </h4>
                      <p className="text-xs text-gray-500 line-clamp-1">{s.subtitle}</p>
                      {s.link && (
                        <p className="text-xs text-blue-600 line-clamp-1 font-mono">
                          🔗 {s.link}
                        </p>
                      )}
                      <div className="flex gap-1 pt-2 border-t">
                        <button
                          onClick={() => editSlide(s)}
                          className="flex-1 px-2 py-1.5 text-xs bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 flex items-center justify-center gap-1"
                        >
                          <Edit2 size={12} /> Sửa
                        </button>
                        <button
                          onClick={() => deleteSlide(s.id)}
                          className="flex-1 px-2 py-1.5 text-xs bg-red-50 text-red-600 rounded-lg hover:bg-red-100 flex items-center justify-center gap-1"
                        >
                          <Trash2 size={12} /> Xóa
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {hero.slides.length === 0 && (
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
                  <ImageIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-500 mb-3">Chưa có slide nào</p>
                  <Button onClick={addSlide} className="bg-[#0A68FF]">
                    <Plus size={16} /> Thêm slide đầu tiên
                  </Button>
                </div>
              )}

              {/* Slide editor modal */}
              <AnimatePresence>
                {editingSlide && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
                    >
                      <div className="flex items-center justify-between p-5 border-b">
                        <h3 className="text-lg font-bold text-gray-900">
                          {editingSlide.id ? 'Sửa slide' : 'Thêm slide'}
                        </h3>
                        <button
                          onClick={() => setEditingSlide(null)}
                          className="p-2 hover:bg-gray-100 rounded-lg"
                        >
                          <X size={20} />
                        </button>
                      </div>
                      <div className="p-5 space-y-4">
                        <Field
                          label="URL ảnh *"
                          value={editingSlide.image}
                          onChange={(v) => setEditingSlide({ ...editingSlide, image: v })}
                        />
                        {editingSlide.image && (
                          <img
                            src={editingSlide.image}
                            alt="preview"
                            className="w-full aspect-video object-cover rounded-lg"
                          />
                        )}
                        <Field
                          label="Tiêu đề *"
                          value={editingSlide.title}
                          onChange={(v) => setEditingSlide({ ...editingSlide, title: v })}
                        />
                        <Field
                          label="Phụ đề"
                          value={editingSlide.subtitle}
                          onChange={(v) => setEditingSlide({ ...editingSlide, subtitle: v })}
                        />
                        <Field
                          label="Link khi click (tuỳ chọn)"
                          value={editingSlide.link}
                          onChange={(v) => setEditingSlide({ ...editingSlide, link: v })}
                          placeholder="/search?type=tour"
                        />
                        <label className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                          <span className="font-medium text-gray-700">Hiển thị</span>
                          <input
                            type="checkbox"
                            checked={editingSlide.active !== false}
                            onChange={(e) =>
                              setEditingSlide({ ...editingSlide, active: e.target.checked })
                            }
                            className="w-5 h-5 accent-[#0A68FF]"
                          />
                        </label>
                      </div>
                      <div className="flex gap-2 p-5 border-t">
                        <Button
                          variant="ghost"
                          onClick={() => setEditingSlide(null)}
                          fullWidth
                        >
                          Hủy
                        </Button>
                        <Button
                          onClick={saveSlide}
                          className="bg-[#0A68FF]"
                          fullWidth
                        >
                          <Check size={16} /> Lưu slide
                        </Button>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* ==== PAYMENT ==== */}
          {activeTab === 'payment' && payment && (
            <div className="space-y-4 max-w-2xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field
                  label="Tên ngân hàng"
                  value={payment.bankName}
                  onChange={(v) => setPayment({ ...payment, bankName: v })}
                />
                <Field
                  label="Số tài khoản"
                  value={payment.bankAccount}
                  onChange={(v) => setPayment({ ...payment, bankAccount: v })}
                />
                <Field
                  label="Chủ tài khoản"
                  value={payment.bankHolder}
                  onChange={(v) => setPayment({ ...payment, bankHolder: v })}
                />
              </div>
              <div className="space-y-2 pt-2 border-t">
                <p className="font-semibold text-gray-900 text-sm">Phương thức thanh toán</p>
                {[
                  ['enableQr', 'QR Code'],
                  ['enableCard', 'Thẻ ngân hàng (Visa/Mastercard)'],
                  ['enableBanking', 'Chuyển khoản ngân hàng'],
                  ['enableEWallet', 'Ví điện tử (MoMo, ZaloPay)'],
                ].map(([k, label]) => (
                  <label
                    key={k}
                    className="flex items-center justify-between p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50"
                  >
                    <span className="font-medium text-gray-700">{label}</span>
                    <input
                      type="checkbox"
                      checked={!!payment[k]}
                      onChange={(e) => setPayment({ ...payment, [k]: e.target.checked })}
                      className="w-5 h-5 accent-[#0A68FF]"
                    />
                  </label>
                ))}
              </div>
              <SaveBtn loading={isSaving} onClick={() => handleSave('payment')} />
            </div>
          )}

          {/* ==== NOTIFICATIONS ==== */}
          {activeTab === 'notifications' && notifications && (
            <div className="space-y-3 max-w-lg">
              {[
                ['newOrder', 'Đơn hàng mới', 'Nhận thông báo khi có đơn đặt mới'],
                ['newPartner', 'Đối tác mới', 'Đối tác đăng ký mới cần duyệt'],
                ['newUser', 'Người dùng mới', 'Thông báo người dùng đăng ký'],
                ['systemAlerts', 'Cảnh báo hệ thống', 'Lỗi hệ thống, downtime'],
                ['weeklyReport', 'Báo cáo tuần', 'Tổng kết doanh thu & hoạt động'],
              ].map(([k, label, desc]) => (
                <label
                  key={k}
                  className="flex items-center justify-between p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50"
                >
                  <div>
                    <p className="font-medium text-gray-900">{label}</p>
                    <p className="text-sm text-gray-500">{desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!notifications[k]}
                    onChange={(e) =>
                      setNotifications({ ...notifications, [k]: e.target.checked })
                    }
                    className="w-5 h-5 accent-[#0A68FF]"
                  />
                </label>
              ))}
              <div className="pt-3 border-t space-y-2">
                <p className="font-semibold text-gray-900 text-sm">Kênh gửi thông báo</p>
                {[
                  ['emailChannel', 'Email'],
                  ['pushChannel', 'Push notification (web)'],
                ].map(([k, label]) => (
                  <label
                    key={k}
                    className="flex items-center justify-between p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50"
                  >
                    <span className="font-medium text-gray-700">{label}</span>
                    <input
                      type="checkbox"
                      checked={!!notifications[k]}
                      onChange={(e) =>
                        setNotifications({ ...notifications, [k]: e.target.checked })
                      }
                      className="w-5 h-5 accent-[#0A68FF]"
                    />
                  </label>
                ))}
              </div>
              <SaveBtn loading={isSaving} onClick={() => handleSave('notifications')} />
            </div>
          )}

          {/* ==== SECURITY ==== */}
          {activeTab === 'security' && security && (
            <div className="space-y-4 max-w-lg">
              <label className="flex items-center justify-between p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <Lock className="text-[#0A68FF]" size={20} />
                  <div>
                    <p className="font-medium text-gray-900">Xác thực 2 yếu tố (2FA)</p>
                    <p className="text-sm text-gray-500">Bảo vệ tài khoản admin bằng OTP</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={!!security.twoFactor}
                  onChange={(e) =>
                    setSecurity({ ...security, twoFactor: e.target.checked })
                  }
                  className="w-5 h-5 accent-[#0A68FF]"
                />
              </label>
              <Field
                label="Thời gian hết phiên (phút)"
                type="number"
                value={security.sessionTimeout}
                onChange={(v) =>
                  setSecurity({ ...security, sessionTimeout: Number(v) })
                }
              />
              <Field
                label="Độ dài mật khẩu tối thiểu"
                type="number"
                value={security.passwordMinLength}
                onChange={(v) =>
                  setSecurity({ ...security, passwordMinLength: Number(v) })
                }
              />
              <label className="flex items-center justify-between p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-50">
                <div>
                  <p className="font-medium text-gray-900">Yêu cầu mật khẩu mạnh</p>
                  <p className="text-sm text-gray-500">Có chữ hoa, số, ký tự đặc biệt</p>
                </div>
                <input
                  type="checkbox"
                  checked={!!security.requireStrongPassword}
                  onChange={(e) =>
                    setSecurity({ ...security, requireStrongPassword: e.target.checked })
                  }
                  className="w-5 h-5 accent-[#0A68FF]"
                />
              </label>
              <SaveBtn loading={isSaving} onClick={() => handleSave('security')} />
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={handleReset}
        title="Khôi phục cài đặt mặc định"
        message="Tất cả cài đặt sẽ được khôi phục về giá trị ban đầu. Hành động này không ảnh hưởng đến hồ sơ cá nhân."
        confirmText="Khôi phục"
        variant="warning"
      />
    </motion.div>
  );
}

// ============ Helpers ============
function Field({ label, type = 'text', value, onChange, placeholder, maxLength }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
      />
    </div>
  );
}

function SaveBtn({ loading, onClick }) {
  return (
    <Button onClick={onClick} disabled={loading} className="bg-[#0A68FF]">
      {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
      {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
    </Button>
  );
}
