import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Mail, Lock, Eye, EyeOff, User, Phone, ArrowRight, Check,
  Calendar, UserCircle, ArrowLeft, AlertCircle,
  CheckCircle2, ShieldCheck
} from 'lucide-react';
import { Button } from '../../components/common';
import AddressSelect from '../../components/common/AddressSelect';
import { authService } from '../../services/api';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../../store/slices/authSlice';
import '../../styles/auth.css';

/**
 * FLOW ĐĂNG KÝ 2 BƯỚC CÓ XÁC MINH EMAIL:
 *
 *  Step 1: User điền form đầy đủ (fullName, email, phone, password, dob, gender, address)
 *          → BE POST /auth/register/otp/request gửi OTP về email
 *          → User tạo status=pending trên BE (chưa kích hoạt).
 *
 *  Step 2: User nhập OTP 6 số
 *          → BE POST /auth/register/otp/verify kích hoạt account + cấp JWT
 *          → FE lưu token, dispatch loginSuccess, navigate về trang chủ.
 *
 * Rate-limit: tối đa 3 lần gửi OTP / 10 phút / email (BE tự chặn).
 * OTP TTL: 5 phút.
 */

const today = new Date();
const maxBirthDate = new Date(
  today.getFullYear() - 10,
  today.getMonth(),
  today.getDate()
).toISOString().split('T')[0];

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

// ============================ Zod Schemas ============================

/** Step 1: Form đăng ký đầy đủ — phải khớp với backend AuthDtos.RegisterRequest */
const registerSchema = z.object({
  name: z
    .string({ required_error: 'Họ tên không được để trống' })
    .min(2, 'Họ tên phải từ 2 ký tự trở lên')
    .max(120, 'Họ tên tối đa 120 ký tự'),

  email: z
    .string({ required_error: 'Email không được để trống' })
    .email('Định dạng email không hợp lệ'),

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

  password: z
    .string({ required_error: 'Mật khẩu không được để trống' })
    .min(6, 'Mật khẩu tối thiểu 6 ký tự')
    .max(64, 'Mật khẩu tối đa 64 ký tự')
    .regex(/[A-Z]/, 'Ít nhất 1 chữ hoa')
    .regex(/[a-z]/, 'Ít nhất 1 chữ thường')
    .regex(/[0-9]/, 'Ít nhất 1 số'),

  dateOfBirth: z
    .string({ required_error: 'Ngày sinh không được để trống' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày sinh không hợp lệ (VD: 2000-01-15)')
    .refine((val) => {
      const date = new Date(val);
      return !isNaN(date.getTime()) && date < today;
    }, { message: 'Ngày sinh phải là ngày trong quá khứ' })
    .refine((val) => {
      const date = new Date(val);
      return date <= new Date(maxBirthDate);
    }, { message: 'Bạn phải đủ 10 tuổi để đăng ký' }),

  gender: z
    .string({ required_error: 'Giới tính không được để trống' })
    .regex(/^(male|female|other)$/, 'Giới tính phải là Nam, Nữ hoặc Khác'),

  address: z
    .string({ required_error: 'Địa chỉ không được để trống' })
    .max(500, 'Địa chỉ tối đa 500 ký tự'),

  agreeTerms: z.boolean().refine(val => val === true, 'Bạn phải đồng ý với điều khoản'),
});

/** Step 2: OTP input */
const otpSchema = z.object({
  otp: z
    .string({ required_error: 'Mã xác nhận không được để trống' })
    .length(6, 'Mã xác nhận gồm 6 chữ số')
    .regex(/^[0-9]{6}$/, 'Mã xác nhận phải là 6 chữ số'),
});

// ============================ OTP Countdown Hook ============================

const OTP_TTL_MS = 5 * 60 * 1000; // 5 phút

function useOtpCountdown(onExpire) {
  const [remaining, setRemaining] = useState(OTP_TTL_MS);
  const [countKey, setCountKey] = useState(0);

  useEffect(() => {
    const expiresAt = Date.now() + OTP_TTL_MS;
    const tick = () => {
      const left = expiresAt - Date.now();
      setRemaining(Math.max(0, left));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [countKey]);

  useEffect(() => {
    if (remaining === 0) onExpire?.();
  }, [remaining, onExpire]);

  const mins = String(Math.floor(remaining / 60000)).padStart(2, '0');
  const secs = String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0');
  return { mins, secs, expired: remaining === 0, reset: () => setCountKey((k) => k + 1) };
}

// ============================ Main Component ============================

export default function RegisterPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // ── Step state ──
  const [step, setStep] = useState(1); // 1 = form, 2 = OTP, 3 = success
  const [error, setError] = useState('');

  // ── Dữ liệu Step 1 chuyển sang Step 2 ──
  const [formPayload, setFormPayload] = useState(null); // { email, password, profile }

  // ── Resend state ──
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);
  const [step2Loading, setStep2Loading] = useState(false);

  // ── Form visibility ──
  const [showPassword, setShowPassword] = useState(false);

  // Ref để disable nút Back khi đang loading
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  // ── Step 1 form ──
  const form = useForm({
    resolver: zodResolver(registerSchema),
    // Lỗi chỉ hiện khi user đã rời field, không hiện ngay khi đang gõ
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      dateOfBirth: '',
      gender: '',
      address: '',
      agreeTerms: false,
    },
  });

  // ── Step 2 form ──
  const otpForm = useForm({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: '' },
  });

  const watchedPassword = form.watch('password', '');
  const countdown = useOtpCountdown(() => setError('Mã xác nhận đã hết hạn. Vui lòng gửi lại mã mới.'));

  // Resend cooldown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // Tự clear error khi user nhập lại OTP
  useEffect(() => {
    const sub = otpForm.watch(() => { if (error) setError(''); });
    return () => sub.unsubscribe();
  }, [otpForm, error]);

  // ======================= Handlers =======================

  /**
   * Step 1: Validate form → gọi BE gửi OTP.
   * Không tạo tài khoản vĩnh viễn ở bước này; chỉ giữ form data và chờ OTP.
   */
  const handleSendOtp = async (data) => {
    setSubmitting(true);
    submittingRef.current = true;
    setError('');
    try {
      const email = data.email.trim().toLowerCase();
      const res = await authService.sendRegistrationOtp(email, data.password);
      if (res.success) {
        setFormPayload({
          email,
          password: data.password,
          profile: {
            fullName: data.name.trim(),
            phone: normalizePhoneVN(data.phone),
            dateOfBirth: data.dateOfBirth,
            gender: data.gender,
            address: data.address.trim(),
          },
        });
        setStep(2);
        setResendCooldown(30);
        countdown.reset();
      } else {
        // Nếu email đã tồn tại → Backend trả 409 → quay về login
        if (res.code === 'EMAIL_EXISTS' || /email.*tồn tại|đã đăng ký/i.test(res.error || '')) {
          setError('Email này đã được đăng ký. Vui lòng đăng nhập hoặc dùng email khác.');
        } else {
          setError(res.error || 'Gửi mã xác nhận thất bại. Vui lòng thử lại.');
        }
      }
    } catch {
      setError('Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  /** Gửi lại OTP khi hết hạn hoặc không nhận được */
  const handleResend = async () => {
    if (resendCooldown > 0 || resendLoading || !formPayload) return;
    setResendLoading(true);
    setError('');
    otpForm.setValue('otp', '');
    try {
      const res = await authService.sendRegistrationOtp(formPayload.email, formPayload.password);
      if (res.success) {
        setResendCooldown(30);
        countdown.reset();
      } else {
        setError(res.error || 'Gửi lại mã thất bại');
      }
    } catch {
      setError('Có lỗi xảy ra khi gửi lại mã');
    } finally {
      setResendLoading(false);
    }
  };

  /**
   * Step 2: Verify OTP → kích hoạt account + lưu profile trong 1 API call.
   * BE nhận profile data cùng lúc, lưu luôn vào DB trong cùng transaction.
   */
  const handleVerifyOtp = async (data) => {
    if (countdown.expired) {
      setError('Mã xác nhận đã hết hạn. Vui lòng gửi lại mã mới.');
      return;
    }
    setStep2Loading(true);
    setError('');
    try {
      // Lấy email từ formPayload (đã có từ step 1), fallback sang form.getValues()
      const email = formPayload?.email ?? form.getValues('email');
      if (!email) {
        setError('Không tìm thấy email. Vui lòng quay lại bước 1.');
        return;
      }

      // Lấy profile data trực tiếp từ step 1 form
      const formData = form.getValues();
      const profileData = {
        fullName: formData.name?.trim(),
        phone: normalizePhoneVN(formData.phone) || null,
        dateOfBirth: formData.dateOfBirth || null,
        gender: formData.gender || null,
        address: formData.address?.trim() || null,
      };

      // Gọi 1 API duy nhất: verify OTP + lưu profile cùng lúc
      const res = await authService.verifyRegistrationOtp(email, data.otp.trim(), profileData);
      if (!res.success) {
        setError(res.error || 'Mã xác nhận không đúng. Vui lòng thử lại.');
        return;
      }

      // Dispatch với user info ĐẦY ĐỦ từ BE (đã có fullName, phone, dob, gender, address)
      dispatch(loginSuccess(res.data));

      setStep(3); // Success
      setTimeout(() => navigate('/', { replace: true }), 1800);
    } catch {
      setError('Có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setStep2Loading(false);
    }
  };

  // ======================= Render =======================

  return (
    <div className="auth-page">
      {/* ===== LEFT BRAND PANEL ===== */}
      <div className="auth-brand auth-brand--orange">
        <div className="auth-brand__blob auth-brand__blob--1" />
        <div className="auth-brand__blob auth-brand__blob--2" />
        <svg className="auth-brand__svg" viewBox="0 0 400 400" aria-hidden="true">
          <circle cx="80" cy="320" r="180" fill="white" />
          <circle cx="200" cy="200" r="80" fill="white" />
        </svg>

        <div className="auth-brand__content">
          <Link to="/" className="auth-brand__logo">
            <span className="auth-brand__logo-text">VinTravel</span>
          </Link>

          <h1 className="auth-brand__title">
            Tham gia VinTravel
            <span className="auth-brand__title-accent">ngay hôm nay!</span>
          </h1>

          <p className="auth-brand__desc">
            Đăng ký miễn phí để nhận ngay những ưu đãi hấp dẫn từ VinTravel
          </p>

          <div className="auth-brand__benefits">
            {[
              { icon: '🎁', text: 'Voucher giảm giá 100K cho thành viên mới' },
              { icon: '💰', text: 'Giá tốt nhất — hoàn tiền nếu tìm thấy rẻ hơn' },
              { icon: '🔔', text: 'Thông báo giá vé máy bay & khách sạn giảm' },
              { icon: '⭐', text: 'Tích điểm đổi quà hấp dẫn' },
            ].map((benefit, index) => (
              <div key={index} className="auth-brand__benefit">
                <span className="auth-brand__benefit-icon">{benefit.icon}</span>
                <span>{benefit.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ===== RIGHT FORM PANEL ===== */}
      <div className="auth-form-wrap">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="auth-form"
        >
          {/* Mobile Logo */}
          <div className="auth-form__mobile-logo">
            <Link to="/">
              <span className="auth-form__mobile-text auth-form__mobile-text--orange">VinTravel</span>
            </Link>
          </div>

          {/* ── Step Indicator (chỉ hiện khi đang ở Step 1 hoặc Step 2) ── */}
          {step !== 3 && (
            <div className="auth-steps">
              <div className={`auth-step ${step >= 1 ? 'auth-step--active' : ''}`}>
                <div className="auth-step__num">1</div>
                <span className="auth-step__label">Điền thông tin</span>
              </div>
              <div className={`auth-steps__line ${step >= 2 ? 'auth-steps__line--active' : ''}`} />
              <div className={`auth-step ${step >= 2 ? 'auth-step--active' : ''}`}>
                <div className="auth-step__num">2</div>
                <span className="auth-step__label">Xác minh email</span>
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* ============================================ */}
            {/* STEP 1: FORM ĐĂNG KÝ */}
            {/* ============================================ */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.25 }}
              >
                {/* Header */}
                <div className="auth-form__header">
                  <h2 className="auth-form__title">Tạo tài khoản</h2>
                  <p className="auth-form__subtitle">
                    Nhanh chóng và dễ dàng!
                    <span className="auth-form__badge auth-form__badge--orange">
                      <ShieldCheck size={12} />
                      Xác minh email
                    </span>
                  </p>
                </div>

                {/* Error */}
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="auth-alert auth-alert--error"
                  >
                    <AlertCircle size={18} className="auth-alert__icon" />
                    <span>{error}</span>
                  </motion.div>
                )}

                {/* Form */}
                <form onSubmit={form.handleSubmit(handleSendOtp)}>
                  {/* Họ tên */}
                  <div className="auth-field">
                    <label className="auth-field__label">
                      Họ và tên<span className="auth-field__label-required">*</span>
                    </label>
                    <div className="auth-field__input-wrap">
                      <input
                        type="text"
                        {...form.register('name')}
                        placeholder="Nhập họ và tên"
                        className={`auth-field__input auth-field__input--has-icon-left auth-field__input--orange ${form.formState.errors.name ? 'auth-field__input--error' : ''}`}
                      />
                      <User size={18} className="auth-field__icon auth-field__icon--orange" />
                    </div>
                    {form.formState.errors.name && (
                      <p className="auth-field__error">{form.formState.errors.name.message}</p>
                    )}
                  </div>

                  {/* Email */}
                  <div className="auth-field">
                    <label className="auth-field__label">
                      Email<span className="auth-field__label-required">*</span>
                    </label>
                    <div className="auth-field__input-wrap">
                      <input
                        type="email"
                        {...form.register('email')}
                        placeholder="email@example.com"
                        className={`auth-field__input auth-field__input--has-icon-left auth-field__input--orange ${form.formState.errors.email ? 'auth-field__input--error' : ''}`}
                      />
                      <Mail size={18} className="auth-field__icon auth-field__icon--orange" />
                    </div>
                    {form.formState.errors.email && (
                      <p className="auth-field__error">{form.formState.errors.email.message}</p>
                    )}
                    <p className="auth-field__hint">Mã xác minh sẽ được gửi đến email này</p>
                  </div>

                  {/* Phone */}
                  <div className="auth-field">
                    <label className="auth-field__label">
                      Số điện thoại<span className="auth-field__label-required">*</span>
                    </label>
                    <div className="auth-field__input-wrap">
                      <input
                        type="tel"
                        {...form.register('phone')}
                        onBlur={(e) => {
                          const formatted = formatPhoneDisplay(e.target.value);
                          if (formatted && formatted !== e.target.value) {
                            form.setValue('phone', formatted, { shouldValidate: true });
                          }
                          e.target.defaultValue = formatted;
                        }}
                        placeholder="VD: 0901 234 567"
                        className={`auth-field__input auth-field__input--has-icon-left auth-field__input--orange ${form.formState.errors.phone ? 'auth-field__input--error' : ''}`}
                      />
                      <Phone size={18} className="auth-field__icon auth-field__icon--orange" />
                    </div>
                    {form.formState.errors.phone && (
                      <p className="auth-field__error">{form.formState.errors.phone.message}</p>
                    )}
                  </div>

                  {/* Password */}
                  <div className="auth-field">
                    <label className="auth-field__label">
                      Mật khẩu<span className="auth-field__label-required">*</span>
                    </label>
                    <div className="auth-field__input-wrap">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        {...form.register('password')}
                        placeholder="Tối thiểu 6 ký tự"
                        className={`auth-field__input auth-field__input--has-icon-left auth-field__input--has-icon-right auth-field__input--orange ${form.formState.errors.password ? 'auth-field__input--error' : ''}`}
                      />
                      <Lock size={18} className="auth-field__icon auth-field__icon--orange" />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="auth-field__toggle-pwd"
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {form.formState.errors.password && (
                      <p className="auth-field__error">{form.formState.errors.password.message}</p>
                    )}

                    {watchedPassword && (
                      <div className="auth-pwd-rules">
                        {[
                          { regex: /.{6,}/, text: '6 ký tự' },
                          { regex: /[A-Z]/, text: '1 chữ hoa' },
                          { regex: /[a-z]/, text: '1 chữ thường' },
                          { regex: /[0-9]/, text: '1 chữ số' },
                        ].map((req, index) => {
                          const ok = req.regex.test(watchedPassword);
                          return (
                            <div key={index} className={`auth-pwd-rule ${ok ? 'auth-pwd-rule--ok' : 'auth-pwd-rule--pending'}`}>
                              <Check size={14} className="auth-pwd-rule__icon" />
                              <span>{req.text}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Gender + DOB */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div className="auth-field">
                      <label className="auth-field__label">
                        Giới tính<span className="auth-field__label-required">*</span>
                      </label>
                      <div className="auth-field__select-wrap">
                        <select
                          {...form.register('gender')}
                          className={`auth-field__select ${form.formState.errors.gender ? 'auth-field__input--error' : ''}`}
                        >
                          <option value="">Chọn</option>
                          <option value="male">Nam</option>
                          <option value="female">Nữ</option>
                          <option value="other">Khác</option>
                        </select>
                        <UserCircle size={18} className="auth-field__icon" />
                        <svg
                          className="auth-field__select-arrow"
                          width="14" height="14" viewBox="0 0 12 12" fill="none"
                          aria-hidden="true"
                        >
                          <path d="M2 4L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      {form.formState.errors.gender && (
                        <p className="auth-field__error">{form.formState.errors.gender.message}</p>
                      )}
                    </div>

                    <div className="auth-field">
                      <label className="auth-field__label">
                        Ngày sinh<span className="auth-field__label-required">*</span>
                      </label>
                      <div className="auth-field__input-wrap">
                        <input
                          type="date"
                          {...form.register('dateOfBirth')}
                          max={maxBirthDate}
                          min="1900-01-01"
                          className={`auth-field__input auth-field__input--has-icon-left auth-field__input--orange ${form.formState.errors.dateOfBirth ? 'auth-field__input--error' : ''}`}
                        />
                        <Calendar size={18} className="auth-field__icon auth-field__icon--orange" />
                      </div>
                      {form.formState.errors.dateOfBirth && (
                        <p className="auth-field__error">{form.formState.errors.dateOfBirth.message}</p>
                      )}
                    </div>
                  </div>

                  {/* Address */}
                  <div className="auth-field">
                    <AddressSelect
                      value={form.watch('address')}
                      onChange={(val) => form.setValue('address', val, { shouldValidate: true })}
                      error={form.formState.errors.address?.message}
                      label="Địa chỉ"
                      placeholder="Số nhà, tên đường (VD: 123 Nguyễn Trãi)"
                      required
                      color="orange"
                    />
                  </div>

                  {/* Terms */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', marginTop: '0.5rem', marginBottom: '1rem' }}>
                    <input
                      type="checkbox"
                      id="agreeTerms"
                      {...form.register('agreeTerms')}
                      style={{
                        marginTop: '0.2rem',
                        width: '1.05rem',
                        height: '1.05rem',
                        accentColor: '#ff6b35',
                        cursor: 'pointer',
                      }}
                    />
                    <label htmlFor="agreeTerms" style={{ fontSize: '0.875rem', color: '#475569', lineHeight: 1.5, cursor: 'pointer' }}>
                      Tôi đồng ý với{' '}
                      <a href="/info/terms" className="auth-link auth-link--orange">Điều khoản dịch vụ</a>
                      {' '}và{' '}
                      <a href="/info/privacy" className="auth-link auth-link--orange">Chính sách bảo mật</a>
                      {' '}của VinTravel
                    </label>
                  </div>
                  {form.formState.errors.agreeTerms && (
                    <p className="auth-field__error">{form.formState.errors.agreeTerms.message}</p>
                  )}

                  {/* Submit */}
                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    isLoading={submitting}
                  >
                    Tiếp tục xác minh email
                    <ArrowRight size={18} />
                  </Button>
                </form>

                {/* Login link */}
                <p className="auth-foot">
                  Đã có tài khoản?{' '}
                  <Link to="/login" className="auth-foot__link auth-foot__link--orange">
                    Đăng nhập ngay
                  </Link>
                </p>

                {/* Partner register */}
                <div className="auth-partner-notice">
                  Bạn là đối tác kinh doanh?{' '}
                  <Link to="/partner-register" className="auth-partner-notice__link">
                    Đăng ký tại đây
                  </Link>
                </div>
              </motion.div>
            )}

            {/* ============================================ */}
            {/* STEP 2: OTP VERIFICATION */}
            {/* ============================================ */}
            {step === 2 && formPayload && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.25 }}
              >
                {/* Back */}
                <button
                  type="button"
                  onClick={() => { setStep(1); setError(''); }}
                  disabled={step2Loading}
                  className="auth-back"
                >
                  <ArrowLeft size={14} />
                  Quay lại chỉnh sửa
                </button>

                {/* Header */}
                <div className="auth-otp-head">
                  <div className="auth-otp-head__icon">
                    <Mail size={22} />
                  </div>
                  <div>
                    <h2 className="auth-otp-head__title">Xác minh email</h2>
                    <p className="auth-otp-head__sub">Nhập mã 6 chữ số đã gửi đến email của bạn</p>
                  </div>
                </div>

                {/* Email target */}
                <div className="auth-otp-target">
                  <p className="auth-otp-target__label">Mã xác nhận đã được gửi đến</p>
                  <p className="auth-otp-target__email">{formPayload.email}</p>
                  <p className="auth-otp-target__hint">
                    Kiểm tra cả <strong>hộp thư rác/spam</strong> nếu không thấy email.
                  </p>
                </div>

                {/* Countdown + Resend */}
                <div className="auth-otp-timer">
                  {countdown.expired ? (
                    <span className="auth-otp-timer__status auth-otp-timer__status--expired">
                      <span className="auth-otp-timer__dot auth-otp-timer__dot--expired" />
                      Mã đã hết hạn
                    </span>
                  ) : (
                    <span className="auth-otp-timer__status">
                      <span className="auth-otp-timer__dot" />
                      Mã có hiệu lực trong
                      <span className="auth-otp-timer__time">
                        {countdown.mins}:{countdown.secs}
                      </span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resendCooldown > 0 || resendLoading}
                    className="auth-otp-resend"
                  >
                    {resendLoading
                      ? 'Đang gửi...'
                      : resendCooldown > 0
                        ? `Gửi lại (${resendCooldown}s)`
                        : 'Gửi lại mã'}
                  </button>
                </div>

                {/* Error */}
                {error && (
                  <div className="auth-alert auth-alert--error">
                    <AlertCircle size={18} className="auth-alert__icon" />
                    <span>{error}</span>
                  </div>
                )}

                {/* OTP Form */}
                <form onSubmit={otpForm.handleSubmit(handleVerifyOtp)}>
                  <div className="auth-field">
                    <label className="auth-field__label">
                      Mã xác nhận<span className="auth-field__label-required">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="_ _ _ _ _ _"
                      autoFocus
                      {...otpForm.register('otp')}
                      disabled={countdown.expired}
                      onInput={(e) => {
                        e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
                      }}
                      className={`auth-otp-input ${otpForm.formState.errors.otp ? 'auth-field__input--error' : ''}`}
                    />
                    {otpForm.formState.errors.otp && (
                      <p className="auth-field__error">{otpForm.formState.errors.otp.message}</p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    isLoading={step2Loading}
                    disabled={countdown.expired}
                  >
                    Xác minh & tạo tài khoản
                    <ArrowRight size={18} />
                  </Button>
                </form>

                {/* Help */}
                <div className="auth-help">
                  <strong style={{ color: '#0f172a' }}>Không nhận được mã?</strong>{' '}
                  Vui lòng kiểm tra thư mục spam hoặc{' '}
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resendCooldown > 0 || resendLoading}
                    className="auth-link auth-link--orange"
                    style={{ background: 'transparent', border: 'none', padding: 0, cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer' }}
                  >
                    gửi lại mã
                  </button>
                  .
                </div>
              </motion.div>
            )}

            {/* ============================================ */}
            {/* STEP 3: SUCCESS */}
            {/* ============================================ */}
            {step === 3 && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="auth-success"
              >
                <div className="auth-success__circle">
                  <CheckCircle2 size={48} />
                </div>
                <h2 className="auth-success__title">Đăng ký thành công!</h2>
                <p className="auth-success__sub">
                  Tài khoản của bạn đã được kích hoạt và xác minh email.
                  <br />
                  Đang chuyển đến trang chủ...
                </p>
                <div className="auth-success__progress">
                  <motion.div
                    className="auth-success__bar"
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 1.6, ease: 'linear' }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
