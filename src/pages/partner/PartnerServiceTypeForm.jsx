import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, X, ImageIcon, Loader2, AlertCircle, MapPin, Clock, Users,
  Check, Hotel, Map, Activity, Plane, Train as TrainIcon, Bus,
  Gift, Sparkles, Info, ChevronRight, ChevronLeft, Save, Star, Tag,
  Plus, Trash2, DoorOpen,
} from 'lucide-react';
import { PageHeader, Button, StatusBadge } from '../../components/common';
import CitySelect from '../../components/common/CitySelect';
import { partnerService } from '../../services/partnerService';
import { publicService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useImageUpload } from '../../hooks/useImageUpload';
import { SERVICE_TYPE_LABEL } from '../../constants/serviceTypes';
import { SERVICE_STATUS } from '../../constants/statuses';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';

const EMPTY_FORM = {
  type: 'hotel',
  name: '',
  slug: '',
  price: '',
  originalPrice: '',
  discountPercent: '',
  location: '',
  destinationId: '',
  description: '',
  shortDescription: '',
  duration: '',
  maxGuests: '',
  pickupInfo: '',
  cancellationPolicy: '',
  amenities: [],
  includes: [],
  tags: [],
  categoryExtra: '',
  images: [],
  featured: false,

  // Transport fields
  airline: '',
  operator: '',
  flightNumber: '',
  trainNumber: '',
  busNumber: '',
  aircraft: '',
  cabinClass: '',
  busType: '',
  seatsAvailable: '',
  baggage: '',
  originStation: '',
  destinationStation: '',
  originCity: '',
  destinationCity: '',
  departureTime: '',
  arrivalTime: '',
};

const TYPE_CARDS = [
  { value: 'hotel',    label: 'Khách sạn',     icon: Hotel,    color: 'from-rose-500 to-pink-500',     hint: 'Phòng, resort, homestay' },
  { value: 'tour',     label: 'Tour',          icon: Map,      color: 'from-emerald-500 to-teal-500',  hint: 'Tour trọn gói theo lịch trình' },
  { value: 'activity', label: 'Hoạt động',     icon: Activity, color: 'from-violet-500 to-purple-500', hint: 'Trải nghiệm, workshop' },
  { value: 'flight',   label: 'Máy bay',       icon: Plane,    color: 'from-sky-500 to-blue-500',      hint: 'Vé máy bay các hãng' },
  { value: 'train',    label: 'Tàu hỏa',       icon: TrainIcon, color: 'from-lime-500 to-green-500',   hint: 'Tàu khách các tuyến' },
  { value: 'bus',      label: 'Xe khách',      icon: Bus,      color: 'from-amber-500 to-orange-500',  hint: 'Xe khách nội địa' },
];

const STEP_KEYS = [
  { key: 'basic',    label: 'Cơ bản',   icon: Info },
  { key: 'pricing',  label: 'Giá & Vị trí', icon: MapPin },
  { key: 'detail',   label: 'Chi tiết', icon: Sparkles },
  { key: 'media',    label: 'Hình ảnh', icon: ImageIcon },
];

const formatCurrency = (v) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(v || 0);

// ============== Sub-components ==============

function ChipInput({ label, placeholder, values, onChange, suggestions = [], error }) {
  const [draft, setDraft] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const addChip = (text) => {
    const t = (text || draft).trim();
    if (!t || values.includes(t)) return;
    onChange([...values, t]);
    setDraft('');
  };

  const removeChip = (idx) => onChange(values.filter((_, i) => i !== idx));

  const filteredSuggestions = useMemo(() => {
    if (!suggestions.length) return [];
    return suggestions
      .filter((s) => !values.includes(s) && s.toLowerCase().includes(draft.toLowerCase()))
      .slice(0, 6);
  }, [draft, suggestions, values]);

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      <div
        className={`min-h-[44px] px-3 py-2 border rounded-xl bg-white focus-within:ring-2 focus-within:ring-[#FF6436]/20 transition ${
          error ? 'border-red-400' : 'border-gray-200 focus-within:border-[#FF6436]'
        }`}
      >
        <div className="flex flex-wrap gap-1.5">
          {values.map((v, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-orange-50 to-amber-50 text-orange-700 text-xs rounded-full border border-orange-200"
            >
              {v}
              <button
                type="button"
                onClick={() => removeChip(i)}
                className="hover:bg-orange-200 rounded-full p-0.5"
              >
                <X size={12} />
              </button>
            </span>
          ))}
          <input
            type="text"
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setShowSuggestions(true); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault();
                addChip();
              }
              if (e.key === 'Backspace' && !draft && values.length) {
                removeChip(values.length - 1);
              }
            }}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            onFocus={() => setShowSuggestions(true)}
            placeholder={values.length ? '' : placeholder}
            className="flex-1 min-w-[120px] outline-none text-sm bg-transparent py-1"
          />
        </div>
      </div>
      {showSuggestions && filteredSuggestions.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {filteredSuggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => addChip(s)}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs rounded-full transition"
            >
              <Plus size={10} /> {s}
            </button>
          ))}
        </div>
      )}
      {error && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertCircle size={12} />{error}</p>}
      <p className="text-xs text-gray-400 mt-1">Nhấn Enter hoặc dấu phẩy để thêm</p>
    </div>
  );
}

function StepIndicator({ currentStep, completedSteps, onStepClick }) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
      <div className="flex items-center justify-between">
        {STEP_KEYS.map((step, i) => {
          const Icon = step.icon;
          const isActive = currentStep === step.key;
          const isCompleted = completedSteps.includes(step.key);
          const isAccessible = isActive || isCompleted || i === 0 || completedSteps.includes(STEP_KEYS[i - 1]?.key);
          return (
            <div key={step.key} className="flex-1 flex items-center">
              <button
                type="button"
                disabled={!isAccessible}
                onClick={() => isAccessible && onStepClick(step.key)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl transition flex-1 ${
                  isActive
                    ? 'bg-[#FF6436] text-white shadow-md'
                    : isCompleted
                      ? 'bg-green-50 text-green-700'
                      : isAccessible
                        ? 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                        : 'bg-gray-50 text-gray-300 cursor-not-allowed'
                }`}
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                  isActive ? 'bg-white/20' : isCompleted ? 'bg-green-500 text-white' : 'bg-gray-200'
                }`}>
                  {isCompleted ? <Check size={14} /> : i + 1}
                </div>
                <span className="text-sm font-medium hidden sm:inline">{step.label}</span>
                <Icon size={16} className="sm:hidden" />
              </button>
              {i < STEP_KEYS.length - 1 && (
                <ChevronRight size={16} className="text-gray-300 mx-1 flex-shrink-0" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function FormSection({ title, description, icon: Icon, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
        {Icon && (
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center">
            <Icon className="text-[#FF6436]" size={20} />
          </div>
        )}
        <div>
          <h3 className="text-base font-semibold text-gray-900">{title}</h3>
          {description && <p className="text-xs text-gray-500 mt-0.5">{description}</p>}
        </div>
      </div>
      {children}
    </motion.div>
  );
}

// ============== Main component ==============

export default function PartnerServiceTypeForm() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [previews, setPreviews] = useState([]);
  const [removeOnUnmount, setRemoveOnUnmount] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [existingStatus, setExistingStatus] = useState(null);
  const [currentStep, setCurrentStep] = useState('basic');
  const [completedSteps, setCompletedSteps] = useState([]);
  const [roomsCount, setRoomsCount] = useState(0);

  const { upload, uploading, error: uploadError, clearError } = useImageUpload();

  const setField = (key, value) => setFormData((prev) => ({ ...prev, [key]: value }));

  // Load destinations từ API thật
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await publicService.getDestinations();
        if (!cancelled) {
          const list = res?.data || res || [];
          setDestinations(Array.isArray(list) ? list : []);
        }
      } catch {
        // Không show toast - destinations optional
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Load data khi edit
  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await partnerService.getService(id);
        if (cancelled) return;
        if (!res?.success && !res?.publicId) {
          dispatch(showToast({ type: 'error', message: res?.message || 'Không tải được dịch vụ' }));
          navigate('/partner/services');
          return;
        }
        const s = res?.data || res || {};
        setExistingStatus(s.status);
        setFormData({
          type: s.type || 'hotel',
          name: s.name || '',
          slug: s.slug || '',
          price: s.price ?? '',
          originalPrice: s.originalPrice ?? '',
          discountPercent: s.discountPercent ?? '',
          location: s.location || '',
          destinationId: s.destinationId ?? '',
          description: s.description || '',
          shortDescription: s.shortDescription || '',
          duration: s.duration || '',
          maxGuests: s.maxGuests ?? '',
          pickupInfo: s.pickupInfo || '',
          cancellationPolicy: s.cancellationPolicy || '',
          amenities: Array.isArray(s.amenities) ? s.amenities : [],
          includes: Array.isArray(s.includes) ? s.includes : [],
          tags: Array.isArray(s.tags) ? s.tags : [],
          categoryExtra: s.categoryExtra || '',
          images: Array.isArray(s.images) ? s.images : [],
          featured: Boolean(s.featured),
          airline: s.airline || '',
          operator: s.operator || '',
          flightNumber: s.flightNumber || '',
          trainNumber: s.trainNumber || '',
          busNumber: s.busNumber || '',
          aircraft: s.aircraft || '',
          cabinClass: s.cabinClass || '',
          busType: s.busType || '',
          seatsAvailable: s.seatsAvailable ?? '',
          baggage: s.baggage || '',
          originStation: s.originStation || '',
          destinationStation: s.destinationStation || '',
          originCity: s.originCity || '',
          destinationCity: s.destinationCity || '',
          departureTime: s.departureTime || '',
          arrivalTime: s.arrivalTime || '',
        });
        setPreviews(
          (Array.isArray(s.images) ? s.images : []).map((url) => ({
            previewUrl: url,
            isLocal: false,
            publicId: null,
          })),
        );

        // Tải số phòng (chỉ cho hotel) — dùng GET /services/{publicId}/rooms
        if (s.type === 'hotel' && s.publicId) {
          try {
            const roomsRes = await partnerService.listRooms(s.publicId);
            if (!cancelled && Array.isArray(roomsRes)) {
              setRoomsCount(roomsRes.length);
            }
          } catch {
            // không quan trọng, chỉ hiển thị badge số
          }
        }
      } catch (err) {
        dispatch(showToast({ type: 'error', message: 'Lỗi tải dịch vụ: ' + (err?.message || '') }));
        navigate('/partner/services');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id, isEdit, dispatch, navigate]);

  useEffect(() => {
    return () => {
      removeOnUnmount.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [removeOnUnmount]);

  const handleFileSelect = async (e) => {
    clearError();
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    e.target.value = '';

    for (const file of files) {
      const localUrl = URL.createObjectURL(file);
      setRemoveOnUnmount((prev) => [...prev, localUrl]);
      const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setPreviews((prev) => [...prev, { previewUrl: localUrl, isLocal: true, tempId }]);

      let url = null;
      let lastError = null;
      try {
        url = await upload(file, 'services');
      } catch (err) {
        lastError = err?.message || 'Upload thất bại';
      }
      // Capture state uploadError mới nhất (tránh closure stale khi loop nhiều file)
      const errMsg = lastError || (typeof uploadError === 'string' ? uploadError : null);

      if (!url) {
        setPreviews((prev) => prev.filter((p) => p.tempId !== tempId));
        URL.revokeObjectURL(localUrl);
        setRemoveOnUnmount((prev) => prev.filter((u) => u !== localUrl));
        dispatch(showToast({
          type: 'error',
          message: `Upload "${file.name}" thất bại${errMsg ? `: ${errMsg}` : ''}`,
        }));
        continue;
      }
      setPreviews((prev) =>
        prev.map((p) => (p.tempId === tempId
          ? { previewUrl: url, isLocal: false, publicId: null }
          : p)),
      );
      URL.revokeObjectURL(localUrl);
      setRemoveOnUnmount((prev) => prev.filter((u) => u !== localUrl));
      setFormData((prev) => ({ ...prev, images: [...(prev.images || []), url] }));
    }
  };

  const removeImage = (idx) => {
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
    setFormData((prev) => ({
      ...prev,
      images: (prev.images || []).filter((_, i) => i !== idx),
    }));
  };

  const moveImage = (idx, direction) => {
    setPreviews((prev) => {
      const next = [...prev];
      const target = idx + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
    setFormData((prev) => {
      const next = [...(prev.images || [])];
      const target = idx + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, images: next };
    });
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Tên dịch vụ là bắt buộc';
    if (!formData.type) errs.type = 'Loại dịch vụ là bắt buộc';

    const priceNum = Number(formData.price);
    if (!formData.price || Number.isNaN(priceNum) || priceNum <= 0) {
      errs.price = 'Giá phải là số > 0';
    }
    if (!formData.location.trim()) {
      errs.location = 'Địa điểm là bắt buộc';
    }
    if (!formData.images?.length) {
      errs.images = 'Cần ít nhất 1 hình ảnh';
    }
    if (formData.originalPrice && Number(formData.originalPrice) < Number(formData.price)) {
      errs.originalPrice = 'Giá gốc phải ≥ giá bán';
    }
    if (formData.discountPercent !== '' && formData.discountPercent !== null) {
      const dp = Number(formData.discountPercent);
      if (Number.isNaN(dp) || dp < 0 || dp > 100) errs.discountPercent = '0–100';
    }

    if (formData.type === 'flight' && !formData.flightNumber.trim()) {
      errs.flightNumber = 'Mã chuyến bay là bắt buộc';
    }
    if (formData.type === 'train' && !formData.trainNumber.trim()) {
      errs.trainNumber = 'Mã chuyến tàu là bắt buộc';
    }
    if (formData.type === 'bus' && !formData.busNumber.trim()) {
      errs.busNumber = 'Mã chuyến xe là bắt buộc';
    }
    return errs;
  };

  const validateStep = (step) => {
    const errs = {};
    if (step === 'basic') {
      if (!formData.type) errs.type = 'Vui lòng chọn loại dịch vụ';
      if (!formData.name.trim()) errs.name = 'Tên dịch vụ là bắt buộc';
    }
    if (step === 'pricing') {
      const priceNum = Number(formData.price);
      if (!formData.price || Number.isNaN(priceNum) || priceNum <= 0) {
        errs.price = 'Giá phải là số > 0';
      }
      if (!formData.location.trim()) errs.location = 'Địa điểm là bắt buộc';
    }
    if (step === 'media') {
      if (!formData.images?.length) errs.images = 'Cần ít nhất 1 hình ảnh';
    }
    return errs;
  };

  const buildPayload = () => {
    const payload = {
      type: formData.type,
      name: formData.name.trim(),
      price: Number(formData.price),
      location: formData.location.trim(),
      description: formData.description.trim() || null,
      shortDescription: formData.shortDescription.trim() || null,
      images: formData.images,
      amenities: formData.amenities,
      featured: Boolean(formData.featured),
    };
    if (formData.destinationId) payload.destinationId = Number(formData.destinationId);

    if (formData.slug.trim()) payload.slug = formData.slug.trim();
    if (formData.originalPrice) payload.originalPrice = Number(formData.originalPrice);
    if (formData.discountPercent !== '' && formData.discountPercent !== null) {
      payload.discountPercent = Number(formData.discountPercent);
    }
    if (formData.maxGuests !== '' && formData.maxGuests !== null) {
      payload.maxGuests = Number(formData.maxGuests);
    }
    if (formData.duration.trim()) payload.duration = formData.duration.trim();
    if (formData.pickupInfo.trim()) payload.pickupInfo = formData.pickupInfo.trim();
    if (formData.categoryExtra.trim()) payload.categoryExtra = formData.categoryExtra.trim();
    if (formData.cancellationPolicy.trim()) {
      payload.cancellationPolicy = formData.cancellationPolicy.trim();
    }
    if (formData.includes.length) payload.includes = formData.includes;
    if (formData.tags.length) payload.tags = formData.tags;

    const transportTypes = ['flight', 'train', 'bus'];
    if (transportTypes.includes(formData.type)) {
      if (formData.airline.trim())        payload.airline = formData.airline.trim();
      if (formData.operator.trim())       payload.operator = formData.operator.trim();
      if (formData.flightNumber.trim())   payload.flightNumber = formData.flightNumber.trim();
      if (formData.trainNumber.trim())    payload.trainNumber = formData.trainNumber.trim();
      if (formData.busNumber.trim())      payload.busNumber = formData.busNumber.trim();
      if (formData.aircraft.trim())       payload.aircraft = formData.aircraft.trim();
      if (formData.cabinClass.trim())     payload.cabinClass = formData.cabinClass.trim();
      if (formData.busType.trim())        payload.busType = formData.busType.trim();
      if (formData.seatsAvailable !== '') payload.seatsAvailable = Number(formData.seatsAvailable);
      if (formData.baggage.trim())        payload.baggage = formData.baggage.trim();
      if (formData.originStation.trim())  payload.originStation = formData.originStation.trim();
      if (formData.destinationStation.trim()) payload.destinationStation = formData.destinationStation.trim();
      if (formData.originCity.trim())         payload.originCity = formData.originCity.trim();
      if (formData.destinationCity.trim())    payload.destinationCity = formData.destinationCity.trim();
      if (formData.departureTime) payload.departureTime = formData.departureTime;
      if (formData.arrivalTime)   payload.arrivalTime = formData.arrivalTime;
    }

    if (formData.type === 'hotel' && !payload.slug && formData.name) {
      const baseSlug = formData.name
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);
      // Thêm suffix ngẫu nhiên để tránh trùng slug unique constraint
      payload.slug = `${baseSlug}-${Math.random().toString(36).substring(2, 8)}`;
    }
    return payload;
  };

  const goToStep = (stepKey) => {
    const stepIndex = STEP_KEYS.findIndex((s) => s.key === stepKey);
    const currentIndex = STEP_KEYS.findIndex((s) => s.key === currentStep);

    // Nếu đi tới, validate step hiện tại
    if (stepIndex > currentIndex) {
      const stepErrors = validateStep(currentStep);
      if (Object.keys(stepErrors).length) {
        setValidationErrors((prev) => ({ ...prev, ...stepErrors }));
        dispatch(showToast({ type: 'error', message: 'Vui lòng hoàn thành bước hiện tại trước' }));
        return;
      }
      setCompletedSteps((prev) => prev.includes(currentStep) ? prev : [...prev, currentStep]);
    }
    setCurrentStep(stepKey);
  };

  const nextStep = () => {
    const currentIndex = STEP_KEYS.findIndex((s) => s.key === currentStep);
    const stepErrors = validateStep(currentStep);
    if (Object.keys(stepErrors).length) {
      setValidationErrors((prev) => ({ ...prev, ...stepErrors }));
      dispatch(showToast({ type: 'error', message: 'Vui lòng điền các trường bắt buộc' }));
      return;
    }
    setValidationErrors((prev) => {
      const next = { ...prev };
      STEP_KEYS[currentIndex] && delete next[STEP_KEYS[currentIndex].key === 'basic' ? 'name' : STEP_KEYS[currentIndex].key === 'pricing' ? 'price' : 'images'];
      return next;
    });
    if (!completedSteps.includes(currentStep)) {
      setCompletedSteps((prev) => [...prev, currentStep]);
    }
    if (currentIndex < STEP_KEYS.length - 1) {
      setCurrentStep(STEP_KEYS[currentIndex + 1].key);
    }
  };

  const prevStep = () => {
    const currentIndex = STEP_KEYS.findIndex((s) => s.key === currentStep);
    if (currentIndex > 0) setCurrentStep(STEP_KEYS[currentIndex - 1].key);
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const errs = validate();
    setValidationErrors(errs);
    if (Object.keys(errs).length) {
      dispatch(showToast({ type: 'error', message: 'Vui lòng kiểm tra các trường lỗi' }));
      // Jump to first invalid step
      if (errs.type || errs.name) setCurrentStep('basic');
      else if (errs.price || errs.location) setCurrentStep('pricing');
      else if (errs.images) setCurrentStep('media');
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = buildPayload();
      const saved = isEdit
        ? await partnerService.updateService(id, payload)
        : await partnerService.createService(payload);
      if (!saved?.publicId) {
        dispatch(showToast({ type: 'error', message: 'Phản hồi không hợp lệ từ máy chủ' }));
        return;
      }
      dispatch(showToast({
        type: 'success',
        message: isEdit ? 'Đã cập nhật dịch vụ' : 'Đã tạo dịch vụ mới',
      }));
      navigate('/partner/services');
    } catch (err) {
      const message = err?.normalized?.message || err?.message || 'không xác định';
      // Lỗi trùng slug khi tạo mới → retry 1 lần với slug unique
      const code = err?.normalized?.code || '';
      if (!isEdit && String(code).toUpperCase() === 'DUPLICATE_SLUG') {
        try {
          const retryPayload = {
            ...buildPayload(),
            slug: `service-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          };
          const retry = await partnerService.createService(retryPayload);
          if (retry?.publicId) {
            dispatch(showToast({ type: 'success', message: 'Đã tạo dịch vụ mới' }));
            navigate('/partner/services');
            return;
          }
        } catch (retryErr) {
          dispatch(showToast({
            type: 'error',
            message: 'Không thể tạo dịch vụ: ' + (retryErr?.normalized?.message || retryErr?.message || ''),
          }));
          return;
        }
      }
      dispatch(showToast({
        type: 'error',
        message: 'Lỗi: ' + message,
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-[#FF6436]" size={32} />
      </div>
    );
  }

  const isTransport = ['flight', 'train', 'bus'].includes(formData.type);
  const isCurrentStepValid = Object.keys(validateStep(currentStep)).length === 0;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      <PageHeader
        title={isEdit ? 'Chỉnh sửa dịch vụ' : 'Thêm dịch vụ mới'}
        subtitle={isEdit ? `Đang sửa dịch vụ #${id}` : 'Tạo dịch vụ cho đối tác'}
        actions={(
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {isEdit && formData.type === 'hotel' && (
              <Link
                to={`/partner/services/${id}/rooms`}
                className="inline-flex items-center gap-2 px-4 py-2 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg hover:bg-purple-100 hover:border-purple-300 transition-colors text-sm font-medium"
              >
                <DoorOpen size={16} />
                Quản lý phòng
                {roomsCount > 0 && (
                  <span className="ml-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-purple-600 text-white text-xs font-semibold">
                    {roomsCount}
                  </span>
                )}
              </Link>
            )}
            {existingStatus && (
              <StatusBadge status={existingStatus} size="lg" />
            )}
          </div>
        )}
      />

      {existingStatus === SERVICE_STATUS.REJECTED && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl p-4 flex gap-3">
          <AlertCircle className="text-red-600 flex-shrink-0" size={20} />
          <div>
            <p className="font-medium text-red-900">Dịch vụ đã bị từ chối</p>
            <p className="text-sm text-red-700 mt-1">
              Vui lòng chỉnh sửa theo lý do bên dưới, sau đó nhấn "Cập nhật" — hệ thống sẽ tự chuyển về trạng thái chờ duyệt.
            </p>
          </div>
        </div>
      )}

      <StepIndicator
        currentStep={currentStep}
        completedSteps={completedSteps}
        onStepClick={goToStep}
      />

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm p-6 max-w-4xl mx-auto pb-24">
        <AnimatePresence mode="wait">
          {currentStep === 'basic' && (
            <motion.div key="basic" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <FormSection
                title="Loại dịch vụ"
                description="Chọn loại phù hợp — bạn sẽ không thể đổi sau khi tạo"
                icon={Tag}
              >
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {TYPE_CARDS.map((t) => {
                    const Icon = t.icon;
                    const active = formData.type === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        disabled={isEdit}
                        onClick={() => setField('type', t.value)}
                        className={`relative p-4 rounded-xl border-2 transition-all text-left ${
                          active
                            ? 'border-[#FF6436] bg-orange-50/50 shadow-md'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        } ${isEdit ? 'opacity-60 cursor-not-allowed' : ''}`}
                      >
                        {active && (
                          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#FF6436] flex items-center justify-center">
                            <Check size={12} className="text-white" />
                          </div>
                        )}
                        <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${t.color} flex items-center justify-center mb-2`}>
                          <Icon className="text-white" size={20} />
                        </div>
                        <div className="font-semibold text-gray-900 text-sm">{t.label}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{t.hint}</div>
                      </button>
                    );
                  })}
                </div>
                {isEdit && (
                  <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                    <Info size={12} /> Không thể thay đổi loại dịch vụ khi chỉnh sửa.
                  </p>
                )}
              </FormSection>

              <div className="mt-6">
                <FormSection title="Tên dịch vụ" description="Đặt tên hấp dẫn, dễ nhớ" icon={Sparkles}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Tên dịch vụ <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setField('name', e.target.value)}
                        placeholder="VD: Vinpearl Resort & Spa Nha Trang"
                        className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 ${
                          validationErrors.name ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-[#FF6436]/20'
                        }`}
                      />
                      {validationErrors.name && (
                        <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                          <AlertCircle size={12} /> {validationErrors.name}
                        </p>
                      )}
                    </div>
                    {formData.type === 'hotel' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Slug <span className="text-xs text-gray-400">(tùy chọn)</span>
                        </label>
                        <input
                          type="text"
                          value={formData.slug}
                          onChange={(e) => setField('slug', e.target.value)}
                          placeholder="vinpearl-resort-nha-trang"
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                        />
                      </div>
                    )}
                  </div>
                  <div className="mt-3">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Mô tả ngắn <span className="text-xs text-gray-400">(hiển thị ở card)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.shortDescription}
                      onChange={(e) => setField('shortDescription', e.target.value)}
                      placeholder="Một câu tóm tắt hấp dẫn…"
                      maxLength={500}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                    />
                  </div>
                </FormSection>
              </div>
            </motion.div>
          )}

          {currentStep === 'pricing' && (
            <motion.div key="pricing" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <FormSection
                title="Giá bán"
                description="Đặt giá hợp lý và hấp dẫn khách hàng"
                icon={Tag}
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Giá bán (VND) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formData.price}
                      onChange={(e) => setField('price', e.target.value)}
                      placeholder="1500000"
                      className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 ${
                        validationErrors.price ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-[#FF6436]/20'
                      }`}
                    />
                    {formData.price && <p className="text-xs text-[#FF6436] font-medium mt-1">{formatCurrency(formData.price)}</p>}
                    {validationErrors.price && <p className="text-xs text-red-500 mt-1">{validationErrors.price}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Giá gốc (VND)</label>
                    <input
                      type="number"
                      value={formData.originalPrice}
                      onChange={(e) => setField('originalPrice', e.target.value)}
                      placeholder="1800000"
                      className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 ${
                        validationErrors.originalPrice ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-[#FF6436]/20'
                      }`}
                    />
                    {formData.originalPrice && Number(formData.originalPrice) > Number(formData.price) && (
                      <p className="text-xs text-green-600 mt-1 font-medium">
                        Tiết kiệm {formatCurrency(Number(formData.originalPrice) - Number(formData.price))}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Giảm giá (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={formData.discountPercent}
                      onChange={(e) => setField('discountPercent', e.target.value)}
                      placeholder="0–100"
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                    />
                  </div>
                </div>
              </FormSection>

              <FormSection
                title="Vị trí"
                description="Chọn tỉnh/thành phố hoặc nhập địa chỉ chi tiết"
                icon={MapPin}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <MapPin size={14} className="inline mr-1" />
                      Tỉnh/Thành phố <span className="text-red-500">*</span>
                    </label>
                    <CitySelect
                      value={formData.destinationId}
                      onChange={(dest) => {
                        setField('destinationId', dest?.id || '');
                        if (dest?.name) setField('location', dest.name);
                      }}
                      destinations={destinations}
                      placeholder="Chọn tỉnh/thành phố từ API"
                    />
                    <input
                      type="text"
                      value={formData.location}
                      onChange={(e) => setField('location', e.target.value)}
                      placeholder="Hoặc nhập địa chỉ chi tiết (VD: 1 Trần Phú, Nha Trang)"
                      className={`w-full mt-2 px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 ${
                        validationErrors.location ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-[#FF6436]/20'
                      }`}
                    />
                    {validationErrors.location && (
                      <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                        <AlertCircle size={12} /> {validationErrors.location}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Users size={14} className="inline mr-1" />
                      Số khách tối đa
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.maxGuests}
                      onChange={(e) => setField('maxGuests', e.target.value)}
                      placeholder="VD: 4"
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                    />
                  </div>
                </div>
              </FormSection>

              {isTransport && (
                <FormSection
                  title={`Thông tin ${SERVICE_TYPE_LABEL[formData.type]}`}
                  description="Thông tin chi tiết cho chuyến đi"
                  icon={Plane}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {formData.type === 'flight' ? 'Hãng hàng không' : formData.type === 'train' ? 'Nhà vận hành' : 'Nhà xe'}
                      </label>
                      <input
                        type="text"
                        value={formData.airline}
                        onChange={(e) => setField('airline', e.target.value)}
                        placeholder={formData.type === 'flight' ? 'Vietnam Airlines' : 'FUTA'}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {formData.type === 'flight' ? 'Mã chuyến bay' : formData.type === 'train' ? 'Mã chuyến tàu' : 'Mã chuyến xe'}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={formData.flightNumber || formData.trainNumber || formData.busNumber || ''}
                        onChange={(e) => {
                          if (formData.type === 'flight') setField('flightNumber', e.target.value);
                          else if (formData.type === 'train') setField('trainNumber', e.target.value);
                          else setField('busNumber', e.target.value);
                        }}
                        placeholder={formData.type === 'flight' ? 'VN123' : formData.type === 'train' ? 'SE7' : 'FUTA-HCM-DN-001'}
                        className={`w-full px-4 py-2.5 border rounded-xl focus:outline-none focus:ring-2 ${
                          validationErrors.flightNumber || validationErrors.trainNumber || validationErrors.busNumber
                            ? 'border-red-400 focus:ring-red-200'
                            : 'border-gray-200 focus:ring-[#FF6436]/20'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {formData.type === 'flight' ? 'Sân bay đi' : 'Ga/Bến đi'}
                      </label>
                      <input
                        type="text"
                        value={formData.originStation}
                        onChange={(e) => setField('originStation', e.target.value)}
                        placeholder={formData.type === 'flight' ? 'Sân bay Tân Sơn Nhất (SGN)' : 'Ga Sài Gòn'}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {formData.type === 'flight' ? 'Sân bay đến' : 'Ga/Bến đến'}
                      </label>
                      <input
                        type="text"
                        value={formData.destinationStation}
                        onChange={(e) => setField('destinationStation', e.target.value)}
                        placeholder={formData.type === 'flight' ? 'Sân bay Đà Nẵng (DAD)' : 'Ga Đà Nẵng'}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Giờ đi</label>
                      <input
                        type="time"
                        value={formData.departureTime}
                        onChange={(e) => setField('departureTime', e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Giờ đến</label>
                      <input
                        type="time"
                        value={formData.arrivalTime}
                        onChange={(e) => setField('arrivalTime', e.target.value)}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                      />
                    </div>
                  </div>
                </FormSection>
              )}
            </motion.div>
          )}

          {currentStep === 'detail' && (
            <motion.div key="detail" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <FormSection
                title="Mô tả chi tiết"
                description="Mô tả đầy đủ để khách hàng hiểu rõ dịch vụ"
                icon={Info}
              >
                <textarea
                  value={formData.description}
                  onChange={(e) => setField('description', e.target.value)}
                  placeholder="Mô tả đầy đủ về dịch vụ…"
                  rows={6}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 resize-none"
                />
              </FormSection>

              {['tour', 'activity', 'combo'].includes(formData.type) && (
                <FormSection
                  title="Thông tin lịch trình"
                  description="Chi tiết về thời lượng, đón khách"
                  icon={Clock}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        <Clock size={14} className="inline mr-1" /> Thời lượng
                      </label>
                      <input
                        type="text"
                        value={formData.duration}
                        onChange={(e) => setField('duration', e.target.value)}
                        placeholder="VD: 3 ngày 2 đêm, 4 giờ"
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Danh mục phụ</label>
                      <input
                        type="text"
                        value={formData.categoryExtra}
                        onChange={(e) => setField('categoryExtra', e.target.value)}
                        placeholder="VD: thiên nhiên, văn hóa, phiêu lưu"
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                      />
                    </div>
                  </div>

                  {['tour', 'activity'].includes(formData.type) && (
                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Thông tin đón khách</label>
                      <textarea
                        value={formData.pickupInfo}
                        onChange={(e) => setField('pickupInfo', e.target.value)}
                        placeholder="Điểm đón, giờ đón, lưu ý…"
                        rows={3}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 resize-none"
                      />
                    </div>
                  )}
                </FormSection>
              )}

              <FormSection
                title="Tiện ích & bao gồm"
                description="Liệt kê các tiện ích đi kèm để thu hút khách"
                icon={Gift}
              >
                <div className="space-y-4">
                  <ChipInput
                    label="Tiện ích"
                    placeholder="VD: Wifi miễn phí, Bể bơi, Bãi đỗ xe..."
                    values={formData.amenities}
                    onChange={(arr) => setField('amenities', arr)}
                    suggestions={['Wifi miễn phí', 'Bể bơi', 'Bãi đỗ xe', 'Điều hòa', 'Bữa sáng', 'Lễ tân 24/7', 'Thang máy', 'Pet-friendly']}
                  />
                  {['tour', 'activity', 'combo'].includes(formData.type) && (
                    <>
                      <ChipInput
                        label="Bao gồm"
                        placeholder="VD: Bữa sáng, vé tham quan, hướng dẫn viên..."
                        values={formData.includes}
                        onChange={(arr) => setField('includes', arr)}
                        suggestions={['Bữa sáng', 'Bữa trưa', 'Bữa tối', 'Hướng dẫn viên', 'Vé tham quan', 'Xe đưa đón', 'Bảo hiểm du lịch']}
                      />
                      <ChipInput
                        label="Tags"
                        placeholder="VD: biển, nghỉ dưỡng, gia đình..."
                        values={formData.tags}
                        onChange={(arr) => setField('tags', arr)}
                        suggestions={['biển', 'núi', 'gia đình', 'cặp đôi', 'mạo hiểm', 'văn hóa', 'ẩm thực', 'sinh thái']}
                      />
                    </>
                  )}
                </div>
              </FormSection>

              <FormSection
                title="Chính sách & tùy chọn"
                description="Chính sách hủy và các tùy chọn nổi bật"
                icon={Info}
              >
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Chính sách hủy</label>
                  <textarea
                    value={formData.cancellationPolicy}
                    onChange={(e) => setField('cancellationPolicy', e.target.value)}
                    placeholder="Miễn phí hủy trước 48 giờ…"
                    rows={3}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 resize-none"
                  />
                </div>

                <div className="mt-4 flex items-center gap-3 p-3 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200">
                  <input
                    id="featured"
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setField('featured', e.target.checked)}
                    className="w-5 h-5 accent-[#FF6436]"
                  />
                  <label htmlFor="featured" className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <Star size={16} className="text-amber-500" />
                    <span>
                      <span className="font-medium">Đánh dấu là dịch vụ nổi bật</span>
                      <span className="text-xs text-gray-500 block">Hiển thị ưu tiên trên trang chủ</span>
                    </span>
                  </label>
                </div>
              </FormSection>
            </motion.div>
          )}

          {currentStep === 'media' && (
            <motion.div key="media" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
              <FormSection
                title="Hình ảnh dịch vụ"
                description={`Upload ít nhất 1 ảnh chất lượng cao. Ảnh đầu tiên là ảnh đại diện.`}
                icon={ImageIcon}
              >
                <div
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition cursor-pointer hover:bg-orange-50/30 ${
                    validationErrors.images ? 'border-red-400 bg-red-50/30' : 'border-gray-300 hover:border-[#FF6436]'
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                    id="image-upload"
                  />
                  {uploading ? (
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="text-[#FF6436] animate-spin" size={40} />
                      <p className="text-sm text-gray-600">Đang tải ảnh lên Cloudinary…</p>
                    </div>
                  ) : (
                    <>
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center mx-auto mb-3">
                        <Upload className="text-[#FF6436]" size={28} />
                      </div>
                      <p className="text-base font-medium text-gray-700">Nhấp để chọn hoặc kéo thả ảnh vào đây</p>
                      <p className="text-xs text-gray-500 mt-1">JPG, PNG, WEBP · Tối đa 10MB/ảnh · Có thể chọn nhiều ảnh</p>
                      <Button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                        className="mt-3 bg-[#FF6436] hover:bg-[#E85A2A]"
                      >
                        <ImageIcon size={16} /> Chọn ảnh
                      </Button>
                    </>
                  )}
                </div>
                {validationErrors.images && (
                  <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                    <AlertCircle size={12} /> {validationErrors.images}
                  </p>
                )}
                {uploadError && (
                  <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                    <AlertCircle size={12} /> {uploadError}
                  </p>
                )}

                {previews.length > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">
                        {previews.length} ảnh · Kéo để sắp xếp lại
                      </span>
                      <Button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-gray-100 text-gray-700 hover:bg-gray-200 text-sm"
                      >
                        <Plus size={14} /> Thêm ảnh
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {previews.map((p, idx) => (
                        <div key={p.tempId || p.previewUrl} className="relative group">
                          <img
                            src={p.previewUrl}
                            alt={`Ảnh ${idx + 1}`}
                            className="w-full h-28 object-cover rounded-xl border-2 border-gray-200 bg-gray-100"
                            onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
                          />
                          {idx === 0 && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#FF6436] text-white text-xs rounded-full font-medium shadow-md">
                              Ảnh chính
                            </span>
                          )}
                          {p.isLocal && (
                            <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center text-xs text-white">
                              <Loader2 size={20} className="animate-spin" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center gap-1">
                            {idx > 0 && (
                              <button
                                type="button"
                                onClick={() => moveImage(idx, -1)}
                                className="p-1.5 bg-white rounded-full text-gray-700 hover:bg-gray-100"
                                title="Di chuyển trái"
                              >
                                <ChevronLeft size={14} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeImage(idx)}
                              className="p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600"
                              title="Xóa"
                            >
                              <Trash2 size={14} />
                            </button>
                            {idx < previews.length - 1 && (
                              <button
                                type="button"
                                onClick={() => moveImage(idx, 1)}
                                className="p-1.5 bg-white rounded-full text-gray-700 hover:bg-gray-100"
                                title="Di chuyển phải"
                              >
                                <ChevronRight size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {previews.length === 0 && (
                  <div className="mt-4 text-sm text-gray-500 flex items-center gap-2 px-4 py-3 bg-gray-50 rounded-xl">
                    <ImageIcon size={16} /> Chưa có ảnh nào. Hãy upload ít nhất 1 ảnh để tiếp tục.
                  </div>
                )}
              </FormSection>
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {/* Sticky action bar */}
      <div className="sticky bottom-0 left-0 right-0 z-10 bg-white border-t border-gray-200 shadow-lg -mx-4 sm:-mx-6 px-4 sm:px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <Button
            type="button"
            onClick={() => navigate('/partner/services')}
            className="bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
            disabled={isSubmitting || uploading}
          >
            Hủy
          </Button>
          <div className="flex items-center gap-2">
            {currentStep !== STEP_KEYS[0].key && (
              <Button
                type="button"
                onClick={prevStep}
                className="bg-gray-100 text-gray-700 hover:bg-gray-200"
                disabled={isSubmitting || uploading}
              >
                <ChevronLeft size={16} /> Quay lại
              </Button>
            )}
            {currentStep !== STEP_KEYS[STEP_KEYS.length - 1].key ? (
              <Button
                type="button"
                onClick={nextStep}
                className="bg-[#FF6436] hover:bg-[#E85A2A]"
                disabled={isSubmitting || uploading || !isCurrentStepValid}
              >
                Tiếp tục <ChevronRight size={16} />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleSubmit}
                className="bg-[#FF6436] hover:bg-[#E85A2A]"
                disabled={isSubmitting || uploading}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin mr-2" size={16} />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Save size={16} /> {isEdit ? 'Cập nhật & gửi duyệt' : 'Tạo dịch vụ'}
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
