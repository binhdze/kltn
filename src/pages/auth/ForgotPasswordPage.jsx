import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useDispatch } from 'react-redux';
import { loginSuccess } from '../../store/slices/authSlice';
import {
  ArrowLeft, Mail, Lock, Eye, EyeOff, ArrowRight,
  Check, KeyRound, AlertCircle, CheckCircle2
} from 'lucide-react';
import { Button } from '../../components/common';
import { authService } from '../../services/api';

// ============================ Zod Schemas ============================

const step1Schema = z.object({
  email: z
    .string({ required_error: 'Email không được để trống' })
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Định dạng email không hợp lệ'),
});

const step2Schema = z.object({
  otp: z
    .string({ required_error: 'Mã xác nhận không được để trống' })
    .length(6, 'Mã xác nhận gồm 6 chữ số')
    .regex(/^[0-9]{6}$/, 'Mã xác nhận phải là 6 chữ số'),

  password: z
    .string({ required_error: 'Mật khẩu mới không được để trống' })
    .min(6, 'Mật khẩu tối thiểu 6 ký tự')
    .max(64, 'Mật khẩu tối đa 64 ký tự')
    .regex(/[A-Z]/, 'Ít nhất 1 chữ hoa')
    .regex(/[a-z]/, 'Ít nhất 1 chữ thường')
    .regex(/[0-9]/, 'Ít nhất 1 số'),

  confirmPassword: z
    .string({ required_error: 'Vui lòng xác nhận mật khẩu' }),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Mật khẩu xác nhận không khớp',
  path: ['confirmPassword'],
});

// ============================ OTP Countdown ============================

const OTP_TTL_MS = 5 * 60 * 1000; // 5 phút

function useOtpCountdown(onExpire) {
  const [remaining, setRemaining] = useState(OTP_TTL_MS);
  const [countKey, setCountKey] = useState(0);

  useEffect(() => {
    const expiresAt = Date.now() + OTP_TTL_MS;
    const tick = () => {
      const left = expiresAt - Date.now();
      if (left <= 0) {
        setRemaining(0);
      } else {
        setRemaining(left);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [countKey]);

  // Listen for resend events
  useEffect(() => {
    const handler = () => setCountKey((k) => k + 1);
    window.addEventListener('__otp_resend', handler);
    return () => window.removeEventListener('__otp_resend', handler);
  }, []);

  useEffect(() => {
    if (remaining === 0) onExpire?.();
  }, [remaining, onExpire]);

  const mins = String(Math.floor(remaining / 60000)).padStart(2, '0');
  const secs = String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0');
  return { mins, secs, expired: remaining === 0, reset: () => window.dispatchEvent(new Event('__otp_resend')) };
}

// ============================ Main Component ============================

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  // ── Step 1 state ──
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [step1Loading, setStep1Loading] = useState(false);
  const [step1Error, setStep1Error] = useState('');

  // ── Step 2 state ──
  const [step2Loading, setStep2Loading] = useState(false);
  const [step2Error, setStep2Error] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  // ── Resend ──
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);

  // ── Password visibility ──
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // ── Forms ──
  const step1Form = useForm({
    resolver: zodResolver(step1Schema),
    defaultValues: { email: '' },
  });

  const step2Form = useForm({
    resolver: zodResolver(step2Schema),
    defaultValues: { otp: '', password: '', confirmPassword: '' },
  });

  const watchedPassword = step2Form.watch('password', '');
  const countdown = useOtpCountdown(() => setStep2Error('Mã xác nhận đã hết hạn. Vui lòng gửi lại mã mới.'));

  // Resend cooldown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // ======================= Handlers =======================

  const handleSendOtp = async (data) => {
    setStep1Loading(true);
    setStep1Error('');
    try {
      const res = await authService.sendForgotPasswordOtp(data.email.trim().toLowerCase());
      if (res.success) {
        setEmail(data.email.trim().toLowerCase());
        setStep(2);
        setResendCooldown(30);
      } else {
        setStep1Error(res.error || 'Gửi mã thất bại. Vui lòng thử lại.');
      }
    } catch {
      setStep1Error('Có lỗi xảy ra. Vui lòng thử lại.');
    }
    setStep1Loading(false);
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || resendLoading) return;
    setResendLoading(true);
    setStep2Error('');
    step2Form.setValue('otp', '');
    try {
      const res = await authService.sendForgotPasswordOtp(email);
      if (res.success) {
        setResendCooldown(30);
        countdown.reset();
      } else {
        setStep2Error(res.error || 'Gửi lại mã thất bại');
      }
    } catch {
      setStep2Error('Có lỗi xảy ra khi gửi lại mã');
    }
    setResendLoading(false);
  };

  const handleReset = async (data) => {
    if (countdown.expired) {
      setStep2Error('Mã xác nhận đã hết hạn. Vui lòng gửi lại mã mới.');
      return;
    }
    setStep2Loading(true);
    setStep2Error('');
    try {
      const res = await authService.resetPassword(email, data.otp.trim(), data.password);
      if (res.success) {
        // Update Redux state với user info mới từ backend
        dispatch(loginSuccess(res.data));
        setResetSuccess(true);
        setTimeout(() => navigate('/', { replace: true }), 2000);
      } else {
        setStep2Error(res.error || 'Mã xác nhận không đúng. Vui lòng thử lại.');
      }
    } catch {
      setStep2Error('Có lỗi xảy ra. Vui lòng thử lại.');
    }
    setStep2Loading(false);
  };

  // ======================= Render =======================

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#E8F1FF] via-white to-orange-50 px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        {/* Back */}
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-800 mb-6 transition-colors text-sm font-medium"
        >
          <ArrowLeft size={16} />
          Quay lại đăng nhập
        </Link>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-xl p-8 md:p-10">

          {/* Logo */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-[#0A68FF] to-[#0052CC] rounded-xl flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-xl">V</span>
            </div>
            <span className="text-xl font-bold text-[#0A68FF]">VinTravel</span>
          </div>

          {/* ── Step 1: Enter Email ── */}
          <AnimatePresence mode="wait">
            {step === 1 && !resetSuccess && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <h2 className="text-2xl font-bold text-gray-900 mb-1">Quên mật khẩu?</h2>
                <p className="text-gray-500 text-sm mb-6">
                  Nhập email đã đăng ký tài khoản. Chúng tôi sẽ gửi mã xác nhận để bạn đặt lại mật khẩu.
                </p>

                {step1Error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm flex items-start gap-2">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    {step1Error}
                  </div>
                )}

                <form onSubmit={step1Form.handleSubmit(handleSendOtp)} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Địa chỉ email <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="email"
                        {...step1Form.register('email')}
                        placeholder="email@example.com"
                        className="w-full pl-11 pr-4 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent transition-all"
                        autoFocus
                      />
                    </div>
                    {step1Form.formState.errors.email && (
                      <p className="mt-1.5 text-sm text-red-500">{step1Form.formState.errors.email.message}</p>
                    )}
                  </div>

                  <Button type="submit" className="w-full" size="lg" isLoading={step1Loading}>
                    Gửi mã xác nhận
                    <ArrowRight size={18} />
                  </Button>
                </form>

                <p className="text-xs text-gray-400 mt-4 text-center">
                  Không nhận được email? Kiểm tra hộp thư rác hoặc thử gửi lại sau 1 phút.
                </p>
              </motion.div>
            )}

            {/* ── Step 2: OTP + New Password ── */}
            {step === 2 && !resetSuccess && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <KeyRound size={20} className="text-[#0A68FF]" />
                  <h2 className="text-2xl font-bold text-gray-900">Nhập mã xác nhận</h2>
                </div>
                <p className="text-gray-500 text-sm mb-1">Mã đã được gửi đến</p>
                <p className="text-[#0A68FF] font-semibold text-sm mb-4 break-all">{email}</p>

                {/* Countdown */}
                <div className="flex items-center justify-between mb-4">
                  {countdown.expired ? (
                    <span className="text-red-500 text-sm font-medium flex items-center gap-1">
                      <AlertCircle size={14} />
                      Mã đã hết hạn
                    </span>
                  ) : (
                    <span className="text-gray-500 text-sm flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-green-500 shrink-0 animate-pulse" />
                      Mã có hiệu lực trong{' '}
                      <strong className="text-gray-800 font-semibold">
                        {countdown.mins}:{countdown.secs}
                      </strong>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resendCooldown > 0 || resendLoading}
                    className="text-sm text-[#0A68FF] hover:underline disabled:text-gray-400 disabled:no-underline font-medium transition-colors"
                  >
                    {resendLoading ? 'Đang gửi...' : resendCooldown > 0 ? `Gửi lại (${resendCooldown}s)` : 'Gửi lại mã'}
                  </button>
                </div>

                {step2Error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm flex items-start gap-2">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    {step2Error}
                  </div>
                )}

                <form onSubmit={step2Form.handleSubmit(handleReset)} className="space-y-4">
                  {/* OTP Input */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Mã xác nhận <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="_ _ _ _ _ _"
                      {...step2Form.register('otp')}
                      className="w-full px-4 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent transition-all text-center text-2xl tracking-[0.4em] font-mono"
                      disabled={countdown.expired}
                    />
                    {step2Form.formState.errors.otp && (
                      <p className="mt-1.5 text-sm text-red-500">{step2Form.formState.errors.otp.message}</p>
                    )}
                  </div>

                  {/* New Password */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Mật khẩu mới <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        {...step2Form.register('password')}
                        placeholder="Tối thiểu 6 ký tự"
                        className="w-full pl-11 pr-12 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {step2Form.formState.errors.password && (
                      <p className="mt-1.5 text-sm text-red-500">{step2Form.formState.errors.password.message}</p>
                    )}
                  </div>

                  {/* Password strength */}
                  {watchedPassword && (
                    <div className="space-y-1">
                      {[
                        { regex: /.{6,}/, text: 'Ít nhất 6 ký tự' },
                        { regex: /[A-Z]/, text: 'Ít nhất 1 chữ hoa' },
                        { regex: /[a-z]/, text: 'Ít nhất 1 chữ thường' },
                        { regex: /[0-9]/, text: 'Ít nhất 1 số' },
                      ].map((req, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <Check size={13} className={req.regex.test(watchedPassword) ? 'text-green-500' : 'text-gray-300'} />
                          <span className={req.regex.test(watchedPassword) ? 'text-green-600' : 'text-gray-400'}>{req.text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Xác nhận mật khẩu <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        {...step2Form.register('confirmPassword')}
                        placeholder="Nhập lại mật khẩu mới"
                        className="w-full pl-11 pr-12 py-3.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF] focus:border-transparent transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {step2Form.formState.errors.confirmPassword && (
                      <p className="mt-1.5 text-sm text-red-500">{step2Form.formState.errors.confirmPassword.message}</p>
                    )}
                  </div>

                  <Button type="submit" className="w-full" size="lg" isLoading={step2Loading}>
                    Đặt lại mật khẩu
                    <ArrowRight size={18} />
                  </Button>
                </form>
              </motion.div>
            )}

            {/* ── Success ── */}
            {resetSuccess && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-8"
              >
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 size={36} className="text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Đặt lại thành công!</h2>
                <p className="text-gray-500 text-sm mb-6">
                  Mật khẩu của bạn đã được thay đổi.<br />
                  Đang chuyển đến trang đăng nhập...
                </p>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-green-500 rounded-full"
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 2, ease: 'linear' }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
