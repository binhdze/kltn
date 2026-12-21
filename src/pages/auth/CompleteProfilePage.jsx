import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Phone, ArrowRight, LogOut, Calendar, UserCircle, Lock, Eye, EyeOff } from 'lucide-react';
import { Button } from '../../components/common';
import AddressSelect from '../../components/common/AddressSelect';
import { authService } from '../../services/api';
import { updateUser, logout } from '../../store/slices/authSlice';

/**
 * Ràng buộc phải khớp với backend CompleteProfileRequest
 * trong server/src/main/java/com/vintravel/modules/users/UserDtos.java
 *
 * Backend yêu cầu bắt buộc:
 *   fullName     — @NotBlank, 2–120 ký tự
 *   phone        — @NotBlank, ^(0|\+84)(3|5|7|8|9)[0-9]{8}$
 *   dateOfBirth  — @NotNull, @Past (ngày trong quá khứ)
 *   address      — @NotBlank, tối đa 500 ký tự
 *   gender       — @NotBlank, male|female|other
 */
const today = new Date();
const maxBirthDate = new Date(today.getFullYear() - 10, today.getMonth(), today.getDate());

// Regex SĐT VN — chuẩn user cung cấp.
// Chấp nhận: "0xxxxxxxxx" (10 số, có 0 đầu) hoặc "xxxxxxxxx" (9 số, không 0).
// Ví dụ: 0901234567, 901234567, 0349791786. Khoảng trắng/dot/dash được normalizePhoneVN strip trước.
const VN_PHONE_REGEX = /^(0?)(3[2-9]|5[6|8|9]|7[0|6-9]|8[0-6|8|9]|9[0-4|6-9])[0-9]{7}$/;

// Chuẩn hoá SĐT VN: bỏ +84/84, khoảng trắng, dấu chấm, gạch ngang → định dạng 0xxxxxxxxx
function normalizePhoneVN(raw) {
  if (!raw) return '';
  const trimmed = String(raw).trim().replace(/[\s.\-]/g, '');
  const stripped = trimmed.replace(/^(\+?84)/, '');
  return stripped.startsWith('0') ? stripped : '0' + stripped;
}

/** Format hiển thị đẹp 0901 234 567 khi blur */
function formatPhoneDisplay(raw) {
  const s = normalizePhoneVN(raw);
  return s.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
}

const schema = z.object({
  fullName: z
    .string({ required_error: 'Họ tên không được để trống' })
    .min(2, 'Họ tên phải từ 2 ký tự trở lên')
    .max(120, 'Họ tên tối đa 120 ký tự'),

  // Chuẩn hoá SĐT trước khi validate: bỏ space/dot/dash/+84 → "0xxxxxxxxx" rồi mới check regex
  // Lưu ý: truyền undefined/'' thẳng cho schema trong để trigger "required_error" đúng nghĩa.
  phone: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() !== '' ? normalizePhoneVN(val) : val),
    z
      .string({ required_error: 'Số điện thoại không được để trống' })
      .trim()
      .regex(
        VN_PHONE_REGEX,
        'Số điện thoại không hợp lệ (VD: 0901234567 hoặc 901234567)'
      )
  ),

  dateOfBirth: z
    .string({ required_error: 'Ngày sinh không được để trống' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày sinh không hợp lệ (VD: 2000-01-15)')
    .refine((val) => {
      const date = new Date(val);
      return !isNaN(date.getTime()) && date < today;
    }, { message: 'Ngày sinh phải là ngày trong quá khứ' })
    .refine((val) => {
      const date = new Date(val);
      return date <= maxBirthDate;
    }, { message: 'Bạn phải đủ 10 tuổi để sử dụng dịch vụ' }),

  address: z
    .string({ required_error: 'Địa chỉ không được để trống' })
    .min(1, 'Địa chỉ không được để trống')
    .max(500, 'Địa chỉ tối đa 500 ký tự'),

  gender: z
    .string({ required_error: 'Giới tính không được để trống' })
    .regex(/^(male|female|other)$/, 'Giới tính phải là Nam, Nữ hoặc Khác'),

  password: z
    .string({ required_error: 'Mật khẩu không được để trống' })
    .min(8, 'Mật khẩu phải từ 8 ký tự trở lên')
    .max(100, 'Mật khẩu tối đa 100 ký tự'),

  confirmPassword: z
    .string({ required_error: 'Vui lòng xác nhận mật khẩu' }),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Mật khẩu xác nhận không khớp',
  path: ['confirmPassword'],
});

export default function CompleteProfilePage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    // Lỗi chỉ hiện khi user đã "động chạm" tới field rồi rời đi (blur),
    // không báo đỏ ngay khi đang gõ ký tự đầu tiên.
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      fullName: user?.fullName || user?.name || '',
      phone: user?.phone || '',
      dateOfBirth: user?.dateOfBirth || '',
      address: user?.address || '',
      gender: user?.gender || '',
    },
  });

  const onSubmit = async (data) => {
    setError('');
    setIsLoading(true);
    const res = await authService.completeProfile({
      fullName: data.fullName.trim(),
      phone: normalizePhoneVN(data.phone),
      dateOfBirth: data.dateOfBirth,
      address: data.address.trim(),
      gender: data.gender,
      password: data.password,
    });
    setIsLoading(false);
    if (res.success) {
      dispatch(updateUser({
        fullName: data.fullName.trim(),
        name: data.fullName.trim(),
        phone: normalizePhoneVN(data.phone),
        profileCompleted: true,
        dateOfBirth: data.dateOfBirth,
        address: data.address.trim(),
        gender: data.gender,
      }));
      // Điều hướng theo role
      const role = res.data?.role || user?.role;
      if (role === 'admin') navigate('/admin', { replace: true });
      else if (role === 'partner') navigate('/partner', { replace: true });
      else navigate('/', { replace: true });
    } else {
      setError(res.error || 'Không thể lưu profile. Vui lòng thử lại.');
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login', { replace: true });
  };

  // Tính max date = hôm nay - 10 tuổi (ít nhất 10 tuổi)
  const today = new Date();
  const maxDate = new Date(today.getFullYear() - 10, today.getMonth(), today.getDate())
    .toISOString()
    .split('T')[0];
  const minDate = '1900-01-01';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#E8F1FF] via-white to-orange-50 px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-lg bg-white rounded-3xl shadow-xl p-8 md:p-10"
      >
        {/* Header */}
        <div className="text-center mb-8">
          {user?.avatarUrl && (
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              className="w-20 h-20 rounded-full mx-auto mb-4 border-4 border-white shadow-md"
              referrerPolicy="no-referrer"
            />
          )}
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
            Hoàn tất hồ sơ của bạn
          </h1>
          <p className="text-gray-600">
            Xin chào <span className="font-semibold text-[#0A68FF]">{user?.fullName || user?.name || 'bạn'}</span>!
            Vui lòng cập nhật thêm thông tin để bắt đầu.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Họ và tên */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Họ và tên <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                {...register('fullName')}
                placeholder="Nguyễn Văn A"
                className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent transition-all"
              />
            </div>
            {errors.fullName && (
              <p className="mt-2 text-sm text-red-500">{errors.fullName.message}</p>
            )}
          </div>

          {/* Số điện thoại */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Số điện thoại <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="tel"
                {...register('phone')}
                onBlur={(e) => {
                  // Format đẹp khi rời field: 0901234567 → 0901 234 567
                  const formatted = formatPhoneDisplay(e.target.value);
                  if (formatted && formatted !== e.target.value) {
                    setValue('phone', formatted, { shouldValidate: true });
                  }
                }}
                placeholder="VD: 0901 234 567 hoặc 901 234 567"
                className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent transition-all"
              />
            </div>
            {errors.phone && (
              <p className="mt-2 text-sm text-red-500">{errors.phone.message}</p>
            )}
          </div>

          {/* Giới tính + Ngày sinh (2 cột) */}
          <div className="grid grid-cols-2 gap-4">
            {/* Giới tính */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Giới tính <span className="text-red-500">*</span></label>
              <div className="relative">
                <UserCircle size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <select
                  {...register('gender')}
                  className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent transition-all bg-white text-gray-700 appearance-none"
                >
                  <option value="">Chọn</option>
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                  <option value="other">Khác</option>
                </select>
                <svg
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                >
                  <path d="M2 4L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              {errors.gender && (
                <p className="mt-2 text-sm text-red-500">{errors.gender.message}</p>
              )}
            </div>

            {/* Ngày sinh */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Ngày sinh <span className="text-red-500">*</span></label>
              <div className="relative">
                <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="date"
                  {...register('dateOfBirth')}
                  max={maxDate}
                  min={minDate}
                  className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent transition-all"
                />
              </div>
              {errors.dateOfBirth && (
                <p className="mt-2 text-sm text-red-500">{errors.dateOfBirth.message}</p>
              )}
            </div>
          </div>

          {/* Địa chỉ */}
          <AddressSelect
            value={watch('address') || ''}
            onChange={(val) => setValue('address', val, { shouldValidate: true })}
            error={errors.address?.message}
            label="Địa chỉ"
            placeholder="Số nhà, tên đường (VD: 123 Nguyễn Trãi)"
            required
            color="blue"
          />

          {/* Email (readonly, từ Google) */}
          {user?.email && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full px-4 py-3.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-500 cursor-not-allowed"
              />
              <p className="mt-1 text-xs text-gray-400">Email được lấy từ tài khoản Google của bạn.</p>
            </div>
          )}

          {/* Mật khẩu — đặt để đăng nhập bằng email/sđt sau này */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mật khẩu <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                {...register('password')}
                placeholder="Tối thiểu 8 ký tự"
                className="w-full pl-11 pr-12 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-2 text-sm text-red-500">{errors.password.message}</p>
            )}
          </div>

          {/* Xác nhận mật khẩu */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Xác nhận mật khẩu <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                {...register('confirmPassword')}
                placeholder="Nhập lại mật khẩu"
                className="w-full pl-11 pr-12 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent transition-all"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-2 text-sm text-red-500">{errors.confirmPassword.message}</p>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" isLoading={isLoading}>
            Hoàn tất và tiếp tục
            <ArrowRight size={18} />
          </Button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-xl transition-colors text-sm"
          >
            <LogOut size={16} />
            Đăng xuất
          </button>
        </form>
      </motion.div>
    </div>
  );
}
