import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Building2, FileText, Hash, Upload, Check, ArrowRight, ArrowLeft,
  Mail, Phone, User, Globe, Briefcase, AlertCircle,
  CheckCircle2, Eye, EyeOff, Lock, Calendar,
} from 'lucide-react';
import { Button } from '../../components/common';
import AddressSelect from '../../components/common/AddressSelect';
import { partnerService } from '../../services/api';

// ────────────────────────────────────────────────────────────────────────────
//  Phone regex (chuẩn Việt Nam)
//
//  Hỗ trợ các đầu số di động VN hiện hành:
//    03x  05x  07x  08x  09x  (đầu số mới từ 2019: 032-039, 052-059, 070-079, 081-089, 090-099)
//
//  Định dạng nhập hợp lệ:
//    1) 0xxxxxxxxx   — 10 số (VD: 0901234567)
//    2) xxxxxxxxx    — 9 số, KHÔNG có 0 ở đầu (VD: 901234567)
//
//  Chuẩn hoá: bỏ space/dot/dash, prepend 0 nếu thiếu → lưu về 10 số "0xxxxxxxxx"
//  (đúng format trong DB).
// ────────────────────────────────────────────────────────────────────────────
const VN_PHONE_REGEX = /^(0?)(3[2-9]|5[6|8|9]|7[0|6-9]|8[0-6|8|9]|9[0-4|6-9])[0-9]{7}$/;

/**
 * Chuẩn hoá SĐT đầu vào → 10 chữ số bắt đầu bằng 0 (khớp format backend mong đợi).
 * Nếu input rỗng → trả về "".
 */
function normalizePhoneVN(raw) {
  if (!raw) return '';
  const trimmed = String(raw).trim().replace(/[\s.\-]/g, '');
  // Bỏ +84 / 84 ở đầu nếu có
  const stripped = trimmed.replace(/^(\+?84)/, '');
  // Đảm bảo bắt đầu bằng 0
  return stripped.startsWith('0') ? stripped : '0' + stripped;
}

/** Format hiển thị 0901 234 567 cho đẹp khi blur */
function formatPhoneDisplay(raw) {
  const s = normalizePhoneVN(raw);
  // 0901234567 -> 0901 234 567
  return s.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
}

/** Loại bỏ placeholder "+84" khỏi placeholder UX (giữ nguyên regex ở trên) */
const PHONE_PLACEHOLDER = 'VD: 0901234567 hoặc 901234567';

// ============================ Zod Schemas ============================

const step1Schema = z.object({
  // Tên công ty — bắt buộc, 2–255 ký tự, cho phép tiếng Việt, số, ký tự đặc biệt
  companyName: z
    .string()
    .trim()
    .min(2, 'Tên công ty phải có ít nhất 2 ký tự')
    .max(255, 'Tên công ty tối đa 255 ký tự'),

  // Mã số thuế VN: 10 hoặc 13 chữ số (10 chữ số cho hộ KD, 13 cho doanh nghiệp)
  taxCode: z
    .string()
    .trim()
    .regex(
      /^(?:\d{10}|\d{13})$/,
      'Mã số thuế phải gồm 10 hoặc 13 chữ số (VD: 0123456789 hoặc 0123456789012)'
    ),

  // Loại hình kinh doanh — bắt buộc chọn 1 trong 6
  category: z.enum(
    ['hotel', 'tour', 'activity', 'transport', 'restaurant', 'combo'],
    { errorMap: () => ({ message: 'Vui lòng chọn loại hình kinh doanh' }) }
  ),

  // Địa chỉ — dùng AddressSelect (luôn >= "Số nhà, Đường, Phường, Quận, Tỉnh")
  address: z
    .string()
    .trim()
    .min(10, 'Vui lòng chọn đầy đủ Tỉnh / Quận / Phường và nhập số nhà'),

  // Thành phố chính — auto-fill từ AddressSelect qua callback onCityChange
  city: z
    .string()
    .trim()
    .min(1, 'Vui lòng chọn Tỉnh/Thành phố ở mục địa chỉ'),

  // Website — optional, nếu có thì phải hợp lệ
  website: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || /^https?:\/\/.+\..+/.test(v),
      'Website phải bắt đầu bằng http:// hoặc https://'
    ),
});

const step2Schema = z.object({
  // Họ tên người đại diện
  representativeName: z
    .string()
    .trim()
    .min(2, 'Họ tên phải có ít nhất 2 ký tự')
    .max(120, 'Họ tên tối đa 120 ký tự'),

  // SĐT người đại diện — dùng regex VN (chuẩn hoá trước khi validate)
  // Lưu ý: truyền undefined/'' thẳng cho schema trong để trigger "required_error" đúng nghĩa.
  representativePhone: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() !== '' ? normalizePhoneVN(val) : val),
    z
      .string({ required_error: 'Số điện thoại không được để trống' })
      .min(1, 'Số điện thoại không được để trống')
      .trim()
      .regex(
        VN_PHONE_REGEX,
        'Số điện thoại không hợp lệ (VD: 0901234567 hoặc 901234567)'
      )
  ),

  // Email đăng nhập & đại diện — dùng email chuẩn, frontend tối đa 254 chars
  email: z
    .string()
    .trim()
    .min(1, 'Email không được để trống')
    .max(254, 'Email tối đa 254 ký tự')
    .email('Định dạng email không hợp lệ'),

  representativeEmail: z
    .string()
    .trim()
    .email('Định dạng email không hợp lệ')
    .or(z.literal(''))
    .optional(),

  // Mật khẩu — 8–64, có chữ + số (chính sách phổ biến cho partner account)
  password: z
    .string()
    .min(8, 'Mật khẩu tối thiểu 8 ký tự')
    .max(64, 'Mật khẩu tối đa 64 ký tự')
    .regex(/[A-Za-z]/, 'Mật khẩu phải có ít nhất 1 chữ cái')
    .regex(/\d/, 'Mật khẩu phải có ít nhất 1 chữ số'),

  passwordConfirm: z.string().min(1, 'Vui lòng xác nhận mật khẩu'),
}).refine((data) => data.password === data.passwordConfirm, {
  message: 'Mật khẩu xác nhận không khớp',
  path: ['passwordConfirm'],
});

const step3Schema = z.object({
  // Tên file giấy phép — đã được set từ upload handler
  businessLicenseUrl: z
    .string()
    .min(1, 'Vui lòng upload giấy phép kinh doanh'),

  // Đồng ý điều khoản
  acceptTerms: z.literal(true, {
    errorMap: () => ({ message: 'Bạn phải đồng ý với điều khoản dịch vụ' }),
  }),
});

// ============================ Category labels (tiếng Việt) ============================
const CATEGORY_OPTIONS = [
  { value: 'hotel',      label: 'Khách sạn & Resort' },
  { value: 'tour',       label: 'Tour du lịch' },
  { value: 'activity',   label: 'Hoạt động & Trải nghiệm' },
  { value: 'transport',  label: 'Vận chuyển (máy bay/tàu/xe)' },
  { value: 'restaurant', label: 'Nhà hàng & Ẩm thực' },
  { value: 'combo',      label: 'Combo nhiều dịch vụ' },
];

const STEP_LABELS = ['Công ty', 'Đại diện', 'Tài liệu', 'Hoàn tất'];

// ============================ Custom Phone Input ============================
// Số điện thoại riêng: hỗ trợ paste "+8490xxx" và tự format đẹp khi blur.
function PhoneField({ name, label, required, value, onChange, onBlur, error, placeholder = PHONE_PLACEHOLDER }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <Phone
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          size={18}
        />
        <input
          type="tel"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={(e) => {
            const formatted = formatPhoneDisplay(e.target.value);
            if (formatted !== e.target.value) onChange(formatted);
            if (onBlur) onBlur(e);
          }}
          placeholder={placeholder}
          maxLength={20}
          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all ${
            error
              ? 'border-red-400 focus:ring-red-200'
              : 'border-gray-200 focus:ring-[#FF6B35]/30 focus:border-[#FF6B35]'
          }`}
        />
      </div>
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  );
}

// ============================ Main Page ============================

export default function PartnerRegisterPage() {
  const [step, setStep] = useState(1);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [finalResponse, setFinalResponse] = useState(null);

  // Lưu data qua 3 step — form stage riêng cho mỗi step
  const step1Form = useForm({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      companyName: '',
      taxCode: '',
      category: '',
      address: '',
      city: '',
      website: '',
    },
    mode: 'onBlur',
  });

  const step2Form = useForm({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      representativeName: '',
      representativePhone: '',
      email: '',
      representativeEmail: '',
      password: '',
      passwordConfirm: '',
    },
    mode: 'onBlur',
  });

  const step3Form = useForm({
    resolver: zodResolver(step3Schema),
    defaultValues: {
      businessLicenseUrl: '',
      acceptTerms: false,
    },
    mode: 'onBlur',
  });

  // ─── Step navigation ──────────────────────────────────────────────────────
  const goNextFromStep1 = async () => {
    const valid = await step1Form.trigger();
    if (!valid) return;
    setStep(2);
  };

  const goNextFromStep2 = async () => {
    const valid = await step2Form.trigger();
    if (!valid) return;
    setStep(3);
  };

  // ─── Final submit ────────────────────────────────────────────────────────
  const handleFinalSubmit = async () => {
    const valid = await step3Form.trigger();
    if (!valid) return;

    setApiLoading(true);
    setApiError('');
    try {
      // Gom data từ cả 3 step + chuẩn hoá SĐT trước khi gửi
      const s1 = step1Form.getValues();
      const s2 = step2Form.getValues();
      const s3 = step3Form.getValues();

      const payload = {
        // Step 1 - Company
        companyName: s1.companyName.trim(),
        taxCode: s1.taxCode.trim(),
        category: s1.category,
        address: s1.address.trim(),
        city: s1.city.trim(),
        website: s1.website?.trim() || null,

        // Step 2 - Representative / login credentials
        representativeName: s2.representativeName.trim(),
        representativePhone: normalizePhoneVN(s2.representativePhone),
        representativeEmail: s2.representativeEmail?.trim() || null,
        email: s2.email.trim().toLowerCase(),
        // SĐT login chính = SĐT đại diện (giữ đồng bộ)
        phone: normalizePhoneVN(s2.representativePhone),
        password: s2.password,

        // Step 3 - Documents
        businessLicenseUrl: s3.businessLicenseUrl,
      };

      const res = await partnerService.submitRegistration(payload);
      if (!res?.success) {
        setApiError(
          res?.error?.message ||
            res?.error ||
            res?.message ||
            'Đăng ký thất bại. Vui lòng thử lại.'
        );
        return;
      }
      setFinalResponse(res.data);
      setStep(4);
    } catch (err) {
      // Lỗi parse JSON hoặc network — đã có fallback trong api.normalizeError
      setApiError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Có lỗi xảy ra. Vui lòng thử lại.'
      );
    } finally {
      setApiLoading(false);
    }
  };

  // ─── File upload handler ──────────────────────────────────────────────────
  // Mô phỏng upload local; nếu có API upload thật thì thay base64 → URL.
  // Ở đây dùng FileReader để đọc base64 ngay để tránh phụ thuộc upload-server.
  const fileInputRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (<= 5 MB) & type
    const okTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (!okTypes.includes(file.type)) {
      setApiError('Chỉ chấp nhận file PDF, JPG, PNG');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setApiError('File tối đa 5 MB');
      return;
    }

    setApiError('');
    setUploadedFile(file);

    // Mô phỏng progress 0 → 100 trong 600 ms
    setUploadingFile(true);
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress((p) => {
        const next = p + 20;
        if (next >= 100) {
          clearInterval(interval);
          setUploadingFile(false);
          // Set giá trị base64 ngắn gọn làm URL giả (BE chấp nhận string).
          // Thực tế: thay bằng call upload file API rồi nhận URL về.
          step3Form.setValue(
            'businessLicenseUrl',
            `local://${file.name}#${file.size}`,
            { shouldValidate: true }
          );
          return 100;
        }
        return next;
      });
    }, 120);
  };

  const removeFile = () => {
    setUploadedFile(null);
    setUploadProgress(0);
    step3Form.setValue('businessLicenseUrl', '', { shouldValidate: true });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Khi load trang → scroll to top
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 bg-gradient-to-br from-[#FF6B35] to-[#E85A2A] rounded-lg flex items-center justify-center">
              <span className="text-white font-bold">V</span>
            </div>
            <span className="text-xl font-bold text-[#FF6B35]">VinTravel</span>
          </Link>

          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#FF6B35] to-[#E85A2A] text-white p-6">
              <h1 className="text-2xl font-bold mb-2">Đăng ký làm đối tác</h1>
              <p className="text-white/80">
                Trở thành đối tác của VinTravel để tiếp cận hàng triệu khách hàng tiềm năng
              </p>
            </div>

            {/* Progress */}
            <div className="px-6 py-5 border-b border-gray-100">
              <div className="flex items-center justify-between">
                {[1, 2, 3, 4].map((s) => (
                  <div key={s} className="flex items-center flex-1 last:flex-none">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold flex-shrink-0 ${
                        s < step
                          ? 'bg-green-500 text-white'
                          : s === step
                          ? 'bg-[#FF6B35] text-white ring-4 ring-[#FF6B35]/20'
                          : 'bg-gray-200 text-gray-500'
                      }`}
                    >
                      {s < step ? <Check size={16} /> : s}
                    </div>
                    {s < 4 && (
                      <div
                        className={`flex-1 h-1 mx-2 ${
                          s < step ? 'bg-green-500' : 'bg-gray-200'
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-2 text-xs text-gray-500 px-1">
                {STEP_LABELS.map((label, i) => (
                  <span key={i} className={step === i + 1 ? 'text-[#FF6B35] font-medium' : ''}>
                    {label}
                  </span>
                ))}
              </div>
            </div>

            {/* Form Content */}
            <div className="p-6 md:p-8">
              {/* ─────────── STEP 1: Company Info ─────────── */}
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                >
                  <div className="space-y-5">
                    <div className="flex items-center gap-2 text-gray-700 mb-2">
                      <Building2 size={20} className="text-[#FF6B35]" />
                      <h2 className="font-semibold">Thông tin doanh nghiệp</h2>
                    </div>

                    {/* Tên công ty */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Tên công ty <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                          type="text"
                          {...step1Form.register('companyName')}
                          placeholder="Công ty TNHH Du lịch ABC"
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all ${
                            step1Form.formState.errors.companyName
                              ? 'border-red-400 focus:ring-red-200'
                              : 'border-gray-200 focus:ring-[#FF6B35]/30 focus:border-[#FF6B35]'
                          }`}
                        />
                      </div>
                      {step1Form.formState.errors.companyName && (
                        <p className="mt-1 text-sm text-red-500">
                          {step1Form.formState.errors.companyName.message}
                        </p>
                      )}
                    </div>

                    {/* MST + Loại hình */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Mã số thuế <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={13}
                            {...step1Form.register('taxCode')}
                            placeholder="0123456789"
                            className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all ${
                              step1Form.formState.errors.taxCode
                                ? 'border-red-400 focus:ring-red-200'
                                : 'border-gray-200 focus:ring-[#FF6B35]/30 focus:border-[#FF6B35]'
                            }`}
                          />
                        </div>
                        {step1Form.formState.errors.taxCode && (
                          <p className="mt-1 text-sm text-red-500">
                            {step1Form.formState.errors.taxCode.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Loại hình <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10" size={18} />
                          <select
                            {...step1Form.register('category')}
                            className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 appearance-none bg-white transition-all ${
                              step1Form.formState.errors.category
                                ? 'border-red-400 focus:ring-red-200'
                                : 'border-gray-200 focus:ring-[#FF6B35]/30 focus:border-[#FF6B35]'
                            }`}
                          >
                            <option value="">— Chọn loại hình —</option>
                            {CATEGORY_OPTIONS.map((c) => (
                              <option key={c.value} value={c.value}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        {step1Form.formState.errors.category && (
                          <p className="mt-1 text-sm text-red-500">
                            {step1Form.formState.errors.category.message}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* AddressSelect - dùng addressService API */}
                    <div>
                      <AddressSelect
                        label="Địa chỉ trụ sở / Đăng ký kinh doanh"
                        required
                        placeholder="Số nhà, tên đường (VD: 12 Nguyễn Trãi)"
                        value={step1Form.watch('address') || ''}
                        error={step1Form.formState.errors.address?.message}
                        onChange={(val) =>
                          step1Form.setValue('address', val, {
                            shouldValidate: true,
                            shouldDirty: true,
                          })
                        }
                        onCityChange={(provinceName) =>
                          step1Form.setValue('city', provinceName, {
                            shouldValidate: true,
                            shouldDirty: true,
                          })
                        }
                      />
                    </div>

                    {/* Website */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Website <span className="text-gray-400 text-xs">(tuỳ chọn)</span>
                      </label>
                      <div className="relative">
                        <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                          type="url"
                          {...step1Form.register('website')}
                          placeholder="https://yourcompany.com"
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all ${
                            step1Form.formState.errors.website
                              ? 'border-red-400 focus:ring-red-200'
                              : 'border-gray-200 focus:ring-[#FF6B35]/30 focus:border-[#FF6B35]'
                          }`}
                        />
                      </div>
                      {step1Form.formState.errors.website && (
                        <p className="mt-1 text-sm text-red-500">
                          {step1Form.formState.errors.website.message}
                        </p>
                      )}
                    </div>

                    <div className="flex justify-end pt-2">
                      <Button
                        type="button"
                        onClick={goNextFromStep1}
                        size="lg"
                        rightIcon={<ArrowRight size={18} />}
                      >
                        Tiếp tục
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ─────────── STEP 2: Representative Info ─────────── */}
              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                >
                  <div className="space-y-5">
                    <div className="flex items-center gap-2 text-gray-700 mb-2">
                      <User size={20} className="text-[#FF6B35]" />
                      <h2 className="font-semibold">Thông tin người đại diện & tài khoản</h2>
                    </div>

                    {/* Họ tên */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Họ tên người đại diện <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                          type="text"
                          {...step2Form.register('representativeName')}
                          placeholder="Nguyễn Văn A"
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all ${
                            step2Form.formState.errors.representativeName
                              ? 'border-red-400 focus:ring-red-200'
                              : 'border-gray-200 focus:ring-[#FF6B35]/30 focus:border-[#FF6B35]'
                          }`}
                        />
                      </div>
                      {step2Form.formState.errors.representativeName && (
                        <p className="mt-1 text-sm text-red-500">
                          {step2Form.formState.errors.representativeName.message}
                        </p>
                      )}
                    </div>

                    {/* SĐT + Email */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Phone — dùng component riêng với regex VN */}
                      <Controller
                        control={step2Form.control}
                        name="representativePhone"
                        render={({ field, fieldState }) => (
                          <PhoneField
                            name="representativePhone"
                            label="Số điện thoại"
                            required
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            error={fieldState.error?.message}
                          />
                        )}
                      />

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Email đăng nhập <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                          <input
                            type="email"
                            {...step2Form.register('email')}
                            placeholder="contact@company.com"
                            className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all ${
                              step2Form.formState.errors.email
                                ? 'border-red-400 focus:ring-red-200'
                                : 'border-gray-200 focus:ring-[#FF6B35]/30 focus:border-[#FF6B35]'
                            }`}
                          />
                        </div>
                        {step2Form.formState.errors.email && (
                          <p className="mt-1 text-sm text-red-500">
                            {step2Form.formState.errors.email.message}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Email đại diện (optional) */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Email liên hệ riêng <span className="text-gray-400 text-xs">(tuỳ chọn, có thể trùng với email đăng nhập)</span>
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                          type="email"
                          {...step2Form.register('representativeEmail')}
                          placeholder="rep@company.com"
                          className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all ${
                            step2Form.formState.errors.representativeEmail
                              ? 'border-red-400 focus:ring-red-200'
                              : 'border-gray-200 focus:ring-[#FF6B35]/30 focus:border-[#FF6B35]'
                          }`}
                        />
                      </div>
                      {step2Form.formState.errors.representativeEmail && (
                        <p className="mt-1 text-sm text-red-500">
                          {step2Form.formState.errors.representativeEmail.message}
                        </p>
                      )}
                    </div>

                    {/* Mật khẩu */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Mật khẩu <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            {...step2Form.register('password')}
                            placeholder="Tối thiểu 8 ký tự"
                            className={`w-full pl-10 pr-10 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all ${
                              step2Form.formState.errors.password
                                ? 'border-red-400 focus:ring-red-200'
                                : 'border-gray-200 focus:ring-[#FF6B35]/30 focus:border-[#FF6B35]'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                          >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {step2Form.formState.errors.password && (
                          <p className="mt-1 text-sm text-red-500">
                            {step2Form.formState.errors.password.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">
                          Nhập lại mật khẩu <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            {...step2Form.register('passwordConfirm')}
                            placeholder="Nhập lại mật khẩu"
                            className={`w-full pl-10 pr-4 py-3 border rounded-xl focus:outline-none focus:ring-2 transition-all ${
                              step2Form.formState.errors.passwordConfirm
                                ? 'border-red-400 focus:ring-red-200'
                                : 'border-gray-200 focus:ring-[#FF6B35]/30 focus:border-[#FF6B35]'
                            }`}
                          />
                        </div>
                        {step2Form.formState.errors.passwordConfirm && (
                          <p className="mt-1 text-sm text-red-500">
                            {step2Form.formState.errors.passwordConfirm.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setStep(1)}
                        leftIcon={<ArrowLeft size={18} />}
                      >
                        Quay lại
                      </Button>
                      <Button
                        type="button"
                        onClick={goNextFromStep2}
                        className="flex-1"
                        size="lg"
                        rightIcon={<ArrowRight size={18} />}
                      >
                        Tiếp tục
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ─────────── STEP 3: Documents ─────────── */}
              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                >
                  <div className="space-y-5">
                    <div className="flex items-center gap-2 text-gray-700 mb-2">
                      <FileText size={20} className="text-[#FF6B35]" />
                      <h2 className="font-semibold">Tài liệu & Điều khoản</h2>
                    </div>

                    {/* Upload */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Giấy phép kinh doanh <span className="text-red-500">*</span>
                      </label>

                      {uploadedFile ? (
                        <div className="border-2 border-green-500 bg-green-50 rounded-xl p-5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                                <Check className="text-white" size={20} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 truncate">{uploadedFile.name}</p>
                                <p className="text-xs text-gray-500">
                                  {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={removeFile}
                              className="text-red-500 hover:text-red-600 px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-red-50 transition-colors"
                            >
                              Xoá
                            </button>
                          </div>
                          {uploadingFile && (
                            <div className="mt-3">
                              <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                                <div
                                  className="bg-green-500 h-2 transition-all duration-200"
                                  style={{ width: `${uploadProgress}%` }}
                                />
                              </div>
                              <p className="text-xs text-gray-500 mt-1">{uploadProgress}%</p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="border-2 border-dashed border-gray-300 hover:border-[#FF6B35] rounded-xl p-8 text-center transition-colors">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={handleFileUpload}
                            className="hidden"
                            id="partner-license-upload"
                          />
                          <label htmlFor="partner-license-upload" className="cursor-pointer">
                            <Upload className="mx-auto text-gray-400 mb-3" size={40} />
                            <p className="text-gray-600 mb-1">Kéo thả file hoặc click để tải lên</p>
                            <p className="text-sm text-gray-400">PDF, JPG, PNG (tối đa 5MB)</p>
                          </label>
                        </div>
                      )}

                      {step3Form.formState.errors.businessLicenseUrl && (
                        <p className="mt-1 text-sm text-red-500">
                          {step3Form.formState.errors.businessLicenseUrl.message}
                        </p>
                      )}
                    </div>

                    {/* Điều khoản */}
                    <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                      <input
                        id="partner-terms"
                        type="checkbox"
                        {...step3Form.register('acceptTerms')}
                        className="mt-1 w-4 h-4 accent-[#FF6B35] cursor-pointer"
                      />
                      <label htmlFor="partner-terms" className="text-sm text-gray-700 cursor-pointer">
                        Tôi đã đọc và đồng ý với{' '}
                        <Link to="/info/terms" className="text-[#FF6B35] underline">Điều khoản dịch vụ</Link>
                        {' '}và{' '}
                        <Link to="/info/privacy" className="text-[#FF6B35] underline">Chính sách bảo mật</Link>
                        {' '}của VinTravel.
                      </label>
                    </div>
                    {step3Form.formState.errors.acceptTerms && (
                      <p className="text-sm text-red-500 -mt-2">
                        {step3Form.formState.errors.acceptTerms.message}
                      </p>
                    )}

                    {/* Hint */}
                    <div className="bg-blue-50 rounded-xl p-4">
                      <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                        <AlertCircle size={18} /> Lưu ý
                      </h4>
                      <ul className="text-sm text-blue-700 space-y-1">
                        <li>• Upload giấy phép kinh doanh <strong>còn hiệu lực</strong></li>
                        <li>• Đảm bảo hình ảnh rõ ràng, không mờ</li>
                        <li>• Thời gian xét duyệt: <strong>1-3 ngày làm việc</strong></li>
                        <li>• Bạn sẽ nhận email thông báo khi hồ sơ được duyệt</li>
                      </ul>
                    </div>

                    {apiError && (
                      <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                        <AlertCircle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-red-700 flex-1">{apiError}</p>
                      </div>
                    )}

                    <div className="flex gap-3 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setStep(2)}
                        leftIcon={<ArrowLeft size={18} />}
                      >
                        Quay lại
                      </Button>
                      <Button
                        type="button"
                        onClick={handleFinalSubmit}
                        className="flex-1"
                        size="lg"
                        isLoading={apiLoading}
                        rightIcon={!apiLoading && <Check size={18} />}
                      >
                        Gửi đăng ký
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* ─────────── STEP 4: Success ─────────── */}
              {step === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-8"
                >
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 className="text-green-500" size={40} />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Đăng ký thành công!</h2>
                  <p className="text-gray-600 mb-2">
                    Cảm ơn <strong>{step2Form.getValues('representativeName') || step1Form.getValues('companyName')}</strong> đã đăng ký làm đối tác của VinTravel.
                  </p>
                  <p className="text-gray-600 mb-6">
                    Chúng tôi sẽ xem xét hồ sơ và phản hồi qua email{' '}
                    <strong className="text-gray-900">{step2Form.getValues('email')}</strong>{' '}
                    trong <strong>1-3 ngày làm việc</strong>.
                  </p>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 text-left">
                    <p className="text-sm text-yellow-800 flex items-start gap-2">
                      <Calendar size={18} className="flex-shrink-0 mt-0.5" />
                      <span>
                        Đăng nhập vào <Link to="/login" className="underline font-medium">đây</Link> sau khi nhận
                        email duyệt để bắt đầu đăng dịch vụ.
                      </span>
                    </p>
                  </div>

                  {finalResponse?.id && (
                    <p className="text-xs text-gray-400 mb-6">
                      Mã hồ sơ: <code className="bg-gray-100 px-2 py-0.5 rounded">{finalResponse.id}</code>
                    </p>
                  )}

                  <div className="flex gap-3 justify-center">
                    <Link to="/">
                      <Button variant="outline" leftIcon={<ArrowLeft size={18} />}>Về trang chủ</Button>
                    </Link>
                    <Link to="/login">
                      <Button rightIcon={<ArrowRight size={18} />}>Đăng nhập ngay</Button>
                    </Link>
                  </div>
                </motion.div>
              )}
            </div>
          </div>

          {/* Footer link */}
          {step < 4 && (
            <p className="text-center text-sm text-gray-500 mt-6">
              Đã có tài khoản?{' '}
              <Link to="/login" className="text-[#FF6B35] hover:underline font-medium">
                Đăng nhập
              </Link>
            </p>
          )}
        </motion.div>
      </div>
    </div>
  );
}
