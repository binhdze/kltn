import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { User, Mail, Phone, Lock, Bell, Globe, Heart, MapPin } from 'lucide-react';
import { Button } from '../../components/common';
import AddressSelect from '../../components/common/AddressSelect';
import AvatarUpload from '../../components/common/AvatarUpload';
import { useSelector, useDispatch } from 'react-redux';
import { updateUser } from '../../store/slices/authSlice';
import { userService } from '../../services/api';
import { apiMediaUrl } from '../../services/httpClient';

const TABS = [
  { id: 'info', label: 'Thông tin cá nhân', icon: User },
  { id: 'password', label: 'Đổi mật khẩu', icon: Lock },
  { id: 'notifications', label: 'Thông báo', icon: Bell },
  { id: 'address', label: 'Địa chỉ', icon: MapPin },
];

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  const reduxUser = useSelector((state) => state.auth.user);
  const [activeTab, setActiveTab] = useState('info');
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [profile, setProfile] = useState({
    fullName: reduxUser?.fullName || reduxUser?.name || '',
    email: reduxUser?.email || '',
    phone: reduxUser?.phone || '',
    gender: reduxUser?.gender || '',
    dateOfBirth: reduxUser?.dateOfBirth || '',
    address: reduxUser?.address || '',
  });

  // Fetch fresh data from backend on mount
  useEffect(() => {
    const fetchProfile = async () => {
      const res = await userService.getProfile();
      if (res.success && res.data) {
        const u = res.data;
        if (u.avatarUrl) dispatch(updateUser({ avatarUrl: u.avatarUrl, avatar: u.avatarUrl }));
        // Fallback với reduxUser khi response thiếu field (tránh ghi đè thành trống)
        setProfile((prev) => ({
          fullName: (u.fullName || u.name) || (prev.fullName || reduxUser?.fullName || reduxUser?.name) || '',
          email: u.email || prev.email || reduxUser?.email || '',
          phone: u.phone || prev.phone || reduxUser?.phone || '',
          gender: u.gender || prev.gender || reduxUser?.gender || '',
          dateOfBirth: u.dateOfBirth || prev.dateOfBirth || reduxUser?.dateOfBirth || '',
          address: u.address || prev.address || reduxUser?.address || '',
        }));
      }
    };
    fetchProfile();
  }, []);

  const uploadAvatar = async (file) => {
    const result = await userService.uploadAvatar(file);
    if (!result.success || !result.data?.url) {
      throw new Error(result.error || 'Không thể đổi ảnh đại diện. Vui lòng thử lại.');
    }
    return result.data.url;
  };

  const handleSaveProfile = async () => {
    setSaveError('');
    setIsLoading(true);
    const res = await userService.updateProfile({
      fullName: profile.fullName.trim(),
      phone: profile.phone?.trim() || null,
      dateOfBirth: profile.dateOfBirth || null,
      address: profile.address?.trim() || null,
      gender: profile.gender || null,
    });
    setIsLoading(false);
    if (res.success && res.data) {
      const u = res.data;
      const updatedUser = {
        ...reduxUser,
        fullName: u.fullName,
        name: u.fullName,
        phone: u.phone,
        dateOfBirth: u.dateOfBirth,
        address: u.address,
        gender: u.gender,
        profileCompleted: true,
      };
      dispatch(updateUser(updatedUser));
      // Also persist to localStorage so Redux rehydrate is consistent
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setIsEditing(false);
    } else {
      setSaveError(res.error || 'Không thể lưu thay đổi. Vui lòng thử lại.');
    }
  };

  const handleCancel = () => {
    // Reset to current Redux/user values
    setProfile({
      fullName: reduxUser?.fullName || reduxUser?.name || '',
      email: reduxUser?.email || '',
      phone: reduxUser?.phone || '',
      gender: reduxUser?.gender || '',
      dateOfBirth: reduxUser?.dateOfBirth || '',
      address: reduxUser?.address || '',
    });
    setIsEditing(false);
    setSaveError('');
  };

  // Max date = today - 10 years, min = 1900
  const today = new Date();
  const maxDate = new Date(today.getFullYear() - 10, today.getMonth(), today.getDate())
    .toISOString()
    .split('T')[0];
  const minDate = '1900-01-01';

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-6">
          {t('profile.myProfile')}
        </h1>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <div className="lg:w-64">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex flex-col items-center mb-6">
                <div className="mb-4">
                  <AvatarUpload
                    value={apiMediaUrl(reduxUser?.avatarUrl)}
                    uploadFile={uploadAvatar}
                    onChange={([url]) => dispatch(updateUser({ avatarUrl: url, avatar: url }))}
                    removable={false}
                    disabled={isLoading}
                  />
                </div>
                <h3 className="font-semibold text-gray-900">{profile.fullName}</h3>
                <p className="text-sm text-gray-500">{profile.email}</p>
              </div>
              <nav className="space-y-1">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                        activeTab === tab.id
                          ? 'bg-[#E8F1FF] text-[#0A68FF]'
                          : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <Icon size={20} />
                      {tab.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1">
            {activeTab === 'info' && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-2xl shadow-sm p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">Thông tin cá nhân</h2>
                  {!isEditing && (
                    <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                      Chỉnh sửa
                    </Button>
                  )}
                </div>

                {saveError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                    {saveError}
                  </div>
                )}

                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Họ và tên
                      </label>
                      <input
                        type="text"
                        value={profile.fullName}
                        onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl disabled:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#0A68FF]"
                        placeholder="Nguyễn Văn A"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Số điện thoại
                      </label>
                      <input
                        type="tel"
                        value={profile.phone}
                        onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl disabled:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#0A68FF]"
                        placeholder="0901234567"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={profile.email}
                      disabled
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl disabled:bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Giới tính
                      </label>
                      <select
                        value={profile.gender}
                        onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl disabled:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#0A68FF] bg-white"
                      >
                        <option value="">Chưa chọn</option>
                        <option value="male">Nam</option>
                        <option value="female">Nữ</option>
                        <option value="other">Khác</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Ngày sinh
                      </label>
                      <input
                        type="date"
                        value={profile.dateOfBirth}
                        onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
                        disabled={!isEditing}
                        max={maxDate}
                        min={minDate}
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl disabled:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#0A68FF]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Địa chỉ
                    </label>
                    <input
                      type="text"
                      value={profile.address}
                      onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                      disabled={!isEditing}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl disabled:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#0A68FF]"
                      placeholder="123 Đường ABC, Quận 1, TP. Hồ Chí Minh"
                    />
                  </div>

                  {isEditing && (
                    <div className="flex gap-3 pt-4">
                      <Button onClick={handleSaveProfile} isLoading={isLoading}>
                        Lưu thay đổi
                      </Button>
                      <Button variant="outline" onClick={handleCancel}>
                        Hủy
                      </Button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'password' && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-2xl shadow-sm p-6"
              >
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Đổi mật khẩu</h2>
                <div className="space-y-4 max-w-md">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Mật khẩu hiện tại
                    </label>
                    <input
                      type="password"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Mật khẩu mới
                    </label>
                    <input
                      type="password"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Xác nhận mật khẩu mới
                    </label>
                    <input
                      type="password"
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]"
                    />
                  </div>
                  <Button>Đổi mật khẩu</Button>
                </div>
              </motion.div>
            )}

            {activeTab === 'notifications' && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-2xl shadow-sm p-6"
              >
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Thông báo</h2>
                <div className="space-y-4">
                  {[
                    { label: 'Nhận thông báo qua email', defaultChecked: true },
                    { label: 'Nhận thông báo qua SMS', defaultChecked: true },
                    { label: 'Thông báo khuyến mãi', defaultChecked: false },
                    { label: 'Thông báo đơn hàng', defaultChecked: true },
                  ].map((item, index) => (
                    <label key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl cursor-pointer">
                      <span className="text-gray-700">{item.label}</span>
                      <input
                        type="checkbox"
                        defaultChecked={item.defaultChecked}
                        className="w-5 h-5 text-[#0A68FF] rounded focus:ring-[#0A68FF]"
                      />
                    </label>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'address' && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-2xl shadow-sm p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-gray-900">�ịa chỉ</h2>
                </div>
                {profile.address ? (
                  <div className="p-4 border border-gray-200 rounded-xl">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="inline-block px-2 py-0.5 bg-green-100 text-green-600 text-xs rounded mb-2">
                          Mặc định
                        </span>
                        <h4 className="font-medium text-gray-900">Địa chỉ của tôi</h4>
                        <p className="text-gray-600 text-sm mt-1">{profile.address}</p>
                        {profile.phone && (
                          <p className="text-gray-500 text-sm mt-1">{profile.phone}</p>
                        )}
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => { setActiveTab('info'); setIsEditing(true); }}>
                        Sửa
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <MapPin size={40} className="mx-auto mb-3 text-gray-300" />
                    <p>Chưa có địa chỉ nào được lưu.</p>
                    <Button size="sm" className="mt-3" onClick={() => { setActiveTab('info'); setIsEditing(true); }}>
                      Thêm địa chỉ
                    </Button>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
