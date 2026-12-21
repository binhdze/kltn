import { useCallback, useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Eye, EyeOff, ArrowRight, Smartphone, ShieldCheck, Lock } from 'lucide-react';
import { Button } from '../../components/common';
import { authService } from '../../services/api';
import { useDispatch } from 'react-redux';
import { loginFailure, loginSuccess } from '../../store/slices/authSlice';
import '../../styles/auth.css';

const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
});

const phoneSchema = z.object({
  phone: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() !== ''
      ? val.replace(/[\s.\-]/g, '').replace(/^(\+?84)/, '')
      : val),
    z
      .string({ required_error: 'Số điện thoại không được để trống' })
      .min(1, 'Số điện thoại không được để trống')
      .trim()
      .regex(
        /^(0?)(3[2-9]|5[6|8|9]|7[0|6-9]|8[0-6|8|9]|9[0-4|6-9])[0-9]{7}$/,
        'Số điện thoại không hợp lệ (VD: 0901234567 hoặc 901234567)'
      )
  ),
});

// Helper xác định target redirect sau login
function getLoginRedirectTarget(user) {
  const role = user?.role;
  const profileCompleted = user?.profileCompleted !== false;
  if (role === 'admin') return '/admin';
  if (role === 'partner') return '/partner';
  if (!profileCompleted) return '/complete-profile';
  return '/';
}

export default function LoginPage() {
  const dispatch = useDispatch();
  const checkout = useLocation().state?.checkout;
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const googleLoginEnabled = import.meta.env.VITE_GOOGLE_LOGIN_ENABLED === 'true'
    && googleClientId
    && googleClientId !== 'YOUR_GOOGLE_CLIENT_ID';
  const [showPassword, setShowPassword] = useState(false);
  const [loginMethod, setLoginMethod] = useState('email');
  const [isLoading, setIsLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null); // 'google' | null
  const [error, setError] = useState('');
  const googleBtnRef = useRef(null); // div sẽ chứa nút Google Sign-In chính thức
  const googleInitializedRef = useRef(false); // chỉ initialize Google SDK 1 lần

  const finishLogin = useCallback((data) => {
    const target = getLoginRedirectTarget(data.user);
    localStorage.setItem('refreshToken', data.refreshToken || '');
    if (target === '/' && typeof checkout?.path === 'string' && /^\/checkout(?:\?|$)/.test(checkout.path)) {
      dispatch(loginSuccess(data));
      return;
    }
    localStorage.setItem('token', data.token || data.accessToken);
    localStorage.setItem('user', JSON.stringify(data.user));
    window.location.href = target;
  }, [checkout, dispatch]);

  // ===== Google OAuth2 callback =====
  useEffect(() => {
    if (!googleLoginEnabled) return undefined;

    window.handleGoogleResponse = async (response) => {
      if (!response?.credential) {
        setError('Đăng nhập Google thất bại. Vui lòng thử lại.');
        setSocialLoading(null);
        return;
      }
      setIsLoading(true);
      setError('');
      try {
        const res = await authService.loginWithGoogle(response.credential);
        if (res.success) {
          finishLogin(res.data);
        } else {
          setError(res.error || 'Đăng nhập Google thất bại');
        }
      } catch (err) {
        console.error('[Google login error]', err);
        setError('Đăng nhập Google thất bại. Vui lòng thử lại.');
      } finally {
        setSocialLoading(null);
        setIsLoading(false);
      }
    };
    return () => { delete window.handleGoogleResponse; };
  }, [finishLogin, googleLoginEnabled]);

  // ===== Render nút Google Sign-In chính thức =====
  useEffect(() => {
    if (!googleLoginEnabled) return undefined;
    if (!googleBtnRef.current) return;
    // Tránh initialize nhiều lần (React StrictMode chạy effect 2 lần)
    if (googleInitializedRef.current) return;

    let retries = 0;
    let timeoutId = null;

    const tryRender = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) {
        if (retries < 25) {
          retries++;
          timeoutId = setTimeout(tryRender, 200);
        }
        return;
      }
      // initialize chỉ chạy 1 lần
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: window.handleGoogleResponse,
        auto_select: false,
        cancel_on_tap_outside: true,
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'signin_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: 360,
      });
      googleInitializedRef.current = true;
    };

    tryRender();
    return () => { clearTimeout(timeoutId); };
  }, [googleClientId, googleLoginEnabled]);

  const emailForm = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const phoneForm = useForm({
    resolver: zodResolver(phoneSchema),
    defaultValues: { phone: '' },
  });

  const handleEmailLogin = async (data) => {
    setIsLoading(true);
    setError('');
    try {
      const response = await authService.loginWithEmail(data.email, data.password);
      if (response.success) {
        finishLogin(response.data);
      } else {
        setError(response.error || 'Email hoặc mật khẩu không đúng');
      }
    } catch (err) {
      console.error('Login error:', err);
      dispatch(loginFailure('Đăng nhập thất bại'));
      setError('Email hoặc mật khẩu không đúng');
    }
    setIsLoading(false);
  };

  const handlePhoneLogin = async (data) => {
    setIsLoading(true);
    setError('');
    try {
      // Chuẩn hoá: bỏ space/dot/dash, đảm bảo bắt đầu bằng 0 → bỏ 0 rồi prepend +84
      const cleanPhone = data.phone.replace(/[\s.\-]/g, '').replace(/^0/, '');
      const response = await authService.loginWithPhone('+84' + cleanPhone);
      if (response.success) {
        finishLogin(response.data);
      } else {
        setError(response.error || 'Số điện thoại không đúng');
      }
    } catch (err) {
      setError('Đăng nhập thất bại');
    }
    setIsLoading(false);
  };

  return (
    <div className="auth-page">
      {/* ===== LEFT BRAND PANEL ===== */}
      <div className="auth-brand auth-brand--blue">
        <div className="auth-brand__blob auth-brand__blob--1" />
        <div className="auth-brand__blob auth-brand__blob--2" />
        <svg className="auth-brand__svg" viewBox="0 0 400 400" aria-hidden="true">
          <circle cx="300" cy="300" r="200" fill="white" />
          <circle cx="350" cy="200" r="100" fill="white" />
        </svg>

        <div className="auth-brand__content">
          <Link to="/" className="auth-brand__logo">
            <span className="auth-brand__logo-text">VinTravel</span>
          </Link>

          <h1 className="auth-brand__title">
            Khám phá Việt Nam
            <span className="auth-brand__title-accent">theo cách của bạn</span>
          </h1>

          <p className="auth-brand__desc">
            Đặt khách sạn, vé máy bay, tour du lịch với giá tốt nhất. Hàng triệu khách du lịch tin tưởng lựa chọn VinTravel.
          </p>

          <div className="auth-brand__stats">
            <div>
              <div className="auth-brand__stat-num">4.5M+</div>
              <div className="auth-brand__stat-label">Khách hàng</div>
            </div>
            <div>
              <div className="auth-brand__stat-num">50K+</div>
              <div className="auth-brand__stat-label">Đối tác</div>
            </div>
            <div>
              <div className="auth-brand__stat-num">100K+</div>
              <div className="auth-brand__stat-label">Dịch vụ</div>
            </div>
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
              <span className="auth-form__mobile-text auth-form__mobile-text--blue">VinTravel</span>
            </Link>
          </div>

          {/* Header */}
          <div className="auth-form__header">
            <h2 className="auth-form__title">Đăng nhập</h2>
            <p className="auth-form__subtitle">
              Chào mừng bạn quay trở lại!
              <span className="auth-form__badge auth-form__badge--blue">
                <ShieldCheck size={12} />
                Bảo mật
              </span>
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="auth-alert auth-alert--error"
            >
              <svg className="auth-alert__icon w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </motion.div>
          )}

          {/* ===== METHOD TOGGLE ===== */}
          <div className="auth-method-toggle">
            <button
              type="button"
              onClick={() => setLoginMethod('email')}
              className={`auth-method-toggle__btn ${loginMethod === 'email' ? 'is-active' : ''}`}
            >
              <Mail size={16} />
              Email
            </button>
            <button
              type="button"
              onClick={() => setLoginMethod('phone')}
              className={`auth-method-toggle__btn ${loginMethod === 'phone' ? 'is-active' : ''}`}
            >
              <Smartphone size={16} />
              Số điện thoại
            </button>
          </div>

          {/* ===== EMAIL FORM ===== */}
          {loginMethod === 'email' && (
            <motion.form
              key="email"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.25 }}
              onSubmit={emailForm.handleSubmit(handleEmailLogin)}
            >
              <div className="auth-field">
                <label className="auth-field__label">Email</label>
                <div className="auth-field__input-wrap">
                  <input
                    type="email"
                    {...emailForm.register('email')}
                    placeholder="email@example.com"
                    className={`auth-field__input auth-field__input--has-icon-left ${emailForm.formState.errors.email ? 'auth-field__input--error' : ''}`}
                  />
                  <Mail size={18} className="auth-field__icon" />
                </div>
                {emailForm.formState.errors.email && (
                  <p className="auth-field__error">{emailForm.formState.errors.email.message}</p>
                )}
              </div>

              <div className="auth-field">
                <label className="auth-field__label">Mật khẩu</label>
                <div className="auth-field__input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...emailForm.register('password')}
                    placeholder="Nhập mật khẩu"
                    className={`auth-field__input auth-field__input--has-icon-left auth-field__input--has-icon-right ${emailForm.formState.errors.password ? 'auth-field__input--error' : ''}`}
                  />
                  <Lock size={18} className="auth-field__icon" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="auth-field__toggle-pwd"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {emailForm.formState.errors.password && (
                  <p className="auth-field__error">{emailForm.formState.errors.password.message}</p>
                )}
              </div>

              <div className="auth-actions">
                <Link to="/forgot-password" className="auth-link">
                  Quên mật khẩu?
                </Link>
              </div>

              <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
                Đăng nhập
                <ArrowRight size={18} />
              </Button>
            </motion.form>
          )}

          {/* ===== PHONE FORM ===== */}
          {loginMethod === 'phone' && (
            <motion.form
              key="phone"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
              onSubmit={phoneForm.handleSubmit(handlePhoneLogin)}
            >
              <div className="auth-field">
                <label className="auth-field__label">Số điện thoại</label>
                <div className="auth-field__phone-wrap">
                  <span className="auth-field__phone-prefix">+84</span>
                  <input
                    type="tel"
                    {...phoneForm.register('phone')}
                    placeholder="901 234 567"
                    className={`auth-field__input auth-field__input--phone ${phoneForm.formState.errors.phone ? 'auth-field__input--error' : ''}`}
                  />
                </div>
                {phoneForm.formState.errors.phone && (
                  <p className="auth-field__error">{phoneForm.formState.errors.phone.message}</p>
                )}
                <p className="auth-field__hint">Hệ thống sẽ gửi mã OTP đến số điện thoại này</p>
              </div>

              <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
                Tiếp tục
                <ArrowRight size={18} />
              </Button>
            </motion.form>
          )}

          {googleLoginEnabled && (
            <>
              {/* Divider */}
              <div className="auth-divider">
                <div className="auth-divider__line" />
                <span className="auth-divider__text">Hoặc đăng nhập với</span>
                <div className="auth-divider__line" />
              </div>

              {/* Social Login — Google Sign-In Button (render by Google SDK) */}
              <div className="auth-google">
                <div ref={googleBtnRef} id="google-signin-button"></div>
              </div>
            </>
          )}

          {/* Register Link */}
          <p className="auth-foot">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="auth-foot__link">
              Đăng ký ngay
            </Link>
          </p>

          {/* Partner Register */}
          <div className="auth-partner-notice">
            Bạn là đối tác?{' '}
            <Link to="/partner-register" className="auth-partner-notice__link">
              Đăng ký tại đây
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
