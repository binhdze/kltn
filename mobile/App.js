import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import ArDirections, { supportsArDirections } from './ArDirections';
import { distanceKm, getCoordinates } from './geo';
import TripPlanner from './TripPlanner';
import OrderCheckInPass from './OrderCheckInPass';
import OrderPdfActions from './OrderPdfActions';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const ACCESS_TOKEN_KEY = 'vintravel.accessToken';
const REFRESH_TOKEN_KEY = 'vintravel.refreshToken';

const secureGet = (key) => Platform.OS === 'web'
  ? AsyncStorage.getItem(key)
  : SecureStore.getItemAsync(key);

const secureSet = (key, value) => Platform.OS === 'web'
  ? AsyncStorage.setItem(key, value)
  : SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });

const secureRemove = async (...keys) => {
  if (Platform.OS === 'web') {
    await AsyncStorage.multiRemove(keys);
    return;
  }
  await Promise.all(keys.map((key) => SecureStore.deleteItemAsync(key)));
};

const COLORS = {
  navy: '#0A1B3D',
  deepBlue: '#003399',
  blue: '#0A68FF',
  orange: '#FF6B35',
  green: '#00A79D',
  red: '#FF3B5C',
  ink: '#111827',
  muted: '#697386',
  line: '#E5E7EB',
  bg: '#F7F8F9',
  white: '#FFFFFF',
  paleBlue: '#E8F1FF',
  paleOrange: '#FFF0EB',
};

const icon = (name) => function VinTravelIcon({ color = COLORS.ink, size = 22 }) {
  return <Ionicons name={name} color={color} size={size} />;
};

const ArrowLeft = icon('arrow-back');
const Bell = icon('notifications-outline');
const BedDouble = icon('bed-outline');
const CalendarDays = icon('calendar-outline');
const ChevronRight = icon('chevron-forward');
const Compass = icon('compass-outline');
const Home = icon('home-outline');
const Heart = icon('heart-outline');
const HeartFilled = icon('heart');
const Chatbubble = icon('chatbubble-ellipses-outline');
const HelpCircle = icon('help-circle-outline');
const PersonCircle = icon('person-circle-outline');
const Receipt = icon('receipt-outline');
const Checkmark = icon('checkmark-circle-outline');
const CloseCircle = icon('close-circle-outline');
const LogOut = icon('log-out-outline');
const MapPin = icon('location-outline');
const Plane = icon('airplane-outline');
const Search = icon('search-outline');
const ShieldCheck = icon('shield-checkmark-outline');
const Sparkles = icon('sparkles-outline');
const Star = icon('star');
const Ticket = icon('ticket-outline');
const User = icon('person-outline');
const WalletCards = icon('wallet-outline');
const BookOpen = icon('book-outline');
const Options = icon('options-outline');
const Pricetag = icon('pricetag-outline');
const Time = icon('time-outline');

const TYPE_META = {
  hotel: { label: 'Khách sạn', icon: BedDouble },
  tour: { label: 'Tour du lịch', icon: Compass },
  activity: { label: 'Hoạt động', icon: Ticket },
  combo: { label: 'Combo', icon: Sparkles },
  flight: { label: 'Vé máy bay', icon: Plane },
  bus: { label: 'Vé xe', icon: Ticket },
  train: { label: 'Vé tàu', icon: Ticket },
};

const MOBILE_SEARCH_TYPES = [
  ['all', 'Tất cả', Sparkles],
  ['hotel', 'Khách sạn', BedDouble],
  ['tour', 'Tour', Compass],
  ['activity', 'Hoạt động', Ticket],
  ['combo', 'Combo', Sparkles],
  ['flight', 'Máy bay', Plane],
  ['train', 'Tàu', Ticket],
  ['bus', 'Xe khách', Ticket],
];

const HOME_SEARCH_TYPES = [
  ['hotel', 'Khách sạn', BedDouble],
  ['flight', 'Máy bay', Plane],
  ['train', 'Tàu hỏa', Ticket],
  ['bus', 'Xe khách', Ticket],
];

const DEFAULT_API = Platform.select({
  android: 'http://10.0.2.2:4000/api',
  ios: 'http://localhost:4000/api',
  default: 'http://localhost:4000/api',
});
const API_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_API;
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL || 'http://localhost:5173';
const SAVED_AR_DESTINATION = 'vintravel.arDestination';
const PAYMENT_METHODS = [['qr', 'VietQR'], ['banking', 'Chuyển khoản'], ['momo', 'MoMo'], ['vnpay', 'VNPay']];

function apiMediaUrl(path) {
  if (!path) return null;
  if (/^(https?:|data:image\/)/i.test(path)) return path;
  if (path.startsWith('/api/')) return API_URL.replace(/\/api\/?$/, '') + path;
  return null;
}

function ProfileAvatar({ user }) {
  const avatar = apiMediaUrl(user?.avatarUrl || user?.avatar_url || user?.avatar);
  const [failed, setFailed] = useState(null);
  const name = user?.name || user?.fullName || user?.full_name || user?.email || 'U';
  return (
    <View style={styles.avatar}>
      {avatar && avatar !== failed ? (
        <Image accessibilityLabel="Ảnh đại diện" source={{ uri: avatar }} style={styles.avatarImage} onError={() => setFailed(avatar)} />
      ) : <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>}
    </View>
  );
}

function unwrap(payload) {
  if (payload == null) return payload;
  return payload.data ?? payload;
}

function toList(payload) {
  const value = unwrap(payload);
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.content)) return value.content;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.banners)) return value.banners;
  if (Array.isArray(value?.services)) return value.services;
  if (Array.isArray(value?.orders)) return value.orders;
  return [];
}

async function requestCurrentCoordinates() {
  if (Platform.OS === 'web' && globalThis.isSecureContext === false) {
    throw new Error('Trình duyệt cần kết nối HTTPS để dùng vị trí. Bạn vẫn có thể tìm theo địa điểm hoặc mở chỉ đường trên bản đồ.');
  }
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    throw new Error('Hãy cho phép VinTravel truy cập vị trí để tìm dịch vụ gần bạn.');
  }
  const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const coordinates = getCoordinates(current.coords);
  if (!coordinates) throw new Error('Chưa lấy được tọa độ. Kiểm tra GPS rồi thử lại.');
  return coordinates;
}

function money(value) {
  const amount = Number(value || 0);
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
}

function showFeedback(title, message) {
  if (Platform.OS === 'web') {
    globalThis.alert([title, message].filter(Boolean).join('\n\n'));
  } else {
    Alert.alert(title, message);
  }
}

function openDirections(destination) {
  if (!destination) return;
  const target = destination.latitude + ',' + destination.longitude;
  Linking.openURL('https://www.google.com/maps/dir/?api=1&destination=' + target)
    .catch(() => showFeedback('Không mở được bản đồ', 'Vui lòng thử lại.'));
}

function dateFromNow(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function bookingDateError(startDate, endDate, isHotel) {
  const isoPattern = /^\d{4}-\d{2}-\d{2}$/;
  const valid = (value) => {
    if (!isoPattern.test(value)) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  };
  if (!valid(startDate) || (isHotel && !valid(endDate))) {
    return 'Vui lòng nhập ngày đúng định dạng YYYY-MM-DD.';
  }
  const today = dateFromNow(0);
  if (startDate < today) return 'Không thể đặt dịch vụ cho ngày đã qua.';
  if (isHotel && endDate <= startDate) return 'Ngày trả phòng phải sau ngày nhận phòng.';
  return '';
}

const STATUS_LABELS = {
  pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', upcoming: 'Sắp diễn ra',
  completion_requested: 'Chờ hoàn tất', completed: 'Hoàn thành', cancelled: 'Đã hủy',
  pending_payment: 'Chờ thanh toán', submitted: 'Đã báo thanh toán', paid: 'Đã thanh toán',
  failed: 'Thanh toán lỗi', refunded: 'Đã hoàn tiền',
};
const CABIN_LABELS = { economy: 'Phổ thông', business: 'Thương gia', premium_economy: 'Phổ thông đặc biệt', first: 'Hạng nhất' };

function statusLabel(value) {
  const key = String(value || '').toLowerCase();
  return STATUS_LABELS[key] || value || 'Đang xử lý';
}

function publicIdOf(item) {
  return item?.publicId || item?.public_id || item?.id;
}

function serviceId(item) {
  return item?.publicId || item?.public_id || item?.servicePublicId || item?.service_public_id || item?.id;
}

function catalogImageUrl(value) {
  const source = typeof value === 'string' ? value.trim() : value?.url;
  if (!source || typeof source !== 'string' || source.includes('vintravel_services_528ac941-0962-41c0-bbb2-86530a9164e8')) return null;
  if (source.startsWith('/images/catalog/')) return API_URL.replace(/\/$/, '') + source;
  return apiMediaUrl(source) || WEB_URL.replace(/\/$/, '') + '/' + source.replace(/^\//, '');
}

function serviceImage(item) {
  const first = Array.isArray(item?.images) ? item.images[0] : null;
  const value = item?.imageUrl || item?.image_url || item?.thumbnailUrl || item?.thumbnail_url
    || item?.coverImage || item?.cover_image || item?.serviceImage || item?.service_image
    || item?.image || first?.url || first;
  return catalogImageUrl(value);
}

function AssistantServiceImage({ uri }) {
  const [failed, setFailed] = useState(false);
  return uri && !failed ? (
    <Image source={{ uri }} style={styles.assistantRecommendationImage} resizeMode="cover" onError={() => setFailed(true)} />
  ) : (
    <View style={[styles.assistantRecommendationImage, styles.assistantImageFallback]}>
      <Compass color={COLORS.blue} size={22} />
    </View>
  );
}

function contentImage(item) {
  const value = item?.heroImage || item?.hero_image || item?.imageUrl || item?.image_url
    || item?.coverImage || item?.cover_image || item?.thumbnailUrl || item?.thumbnail_url;
  return catalogImageUrl(value);
}

function servicePrice(item) {
  if (item?.stay) return Number(item.price);
  return Number(item?.salePrice || item?.sale_price || item?.priceFrom || item?.price_from
    || item?.price || item?.minPrice || item?.min_price || 0);
}

function bannerFilters(banner) {
  const link = String(banner?.link || '');
  const queryString = link.includes('?') ? link.split('?')[1] : '';
  const params = {};
  queryString.split('&').filter(Boolean).forEach((pair) => {
    const [rawKey, ...rawValue] = pair.split('=');
    const key = decodeURIComponent(rawKey || '');
    const value = decodeURIComponent(rawValue.join('=').replace(/\+/g, ' '));
    if (key) params[key] = value;
  });

  let type = params.type || 'all';
  let keyword = params.location || params.q || '';
  const copy = `${banner?.title || ''} ${banner?.subtitle || ''}`.toLocaleLowerCase('vi-VN');

  // Các banner cũ có thể chỉ trỏ tới /search. Suy luận bộ lọc để CTA
  // trên mobile vẫn mở đúng danh mục có dữ liệu.
  if (copy.includes('hạ long')) {
    type = 'activity';
    keyword = keyword || 'Hạ Long';
  } else if (copy.includes('nha trang')) {
    type = 'tour';
    keyword = keyword || 'Nha Trang';
  } else if (type === 'all' && (copy.includes('tour') || copy.includes('mùa hè'))) {
    type = 'tour';
  }

  return { type: MOBILE_SEARCH_TYPES.some(([value]) => value === type) ? type : 'all', keyword };
}

function serviceName(item) {
  return item?.name || item?.title || item?.serviceName || item?.service_name || 'Dịch vụ VinTravel';
}

function typeMeta(item) {
  const key = String(item?.type || item?.serviceType || item?.service_type || '').toLowerCase();
  return TYPE_META[key] || { label: 'Dịch vụ', icon: Sparkles };
}

function Brand({ dark = false }) {
  return (
    <View style={styles.brandRow}>
      <Text style={[styles.brandVin, dark && styles.brandVinDark]}>Vin</Text>
      <Text style={styles.brandTravel}>Travel</Text>
    </View>
  );
}

function EmptyState({ title, description, action, onAction }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconWrap}><Search color={COLORS.blue} size={30} strokeWidth={2.2} /></View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{description}</Text>
      {action ? (
        <Pressable style={styles.secondaryButton} onPress={onAction}>
          <Text style={styles.secondaryButtonText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function ServiceCard({ item, onPress, favorite = false, onToggleFavorite }) {
  const image = serviceImage(item);
  const [imageFailed, setImageFailed] = useState(false);
  const location = item?.location || item?.city || item?.address || 'Việt Nam';
  const price = item?.salePrice || item?.priceFrom || item?.price || item?.minPrice;
  const meta = typeMeta(item);
  const TypeIcon = meta.icon;
  useEffect(() => setImageFailed(false), [image]);
  return (
    <Pressable style={styles.card} onPress={() => onPress(item)}>
      <View style={styles.cardImageWrap}>
        {image && !imageFailed ? (
          <Image source={{ uri: String(image) }} style={styles.cardImage} resizeMode="cover" onError={() => setImageFailed(true)} />
        ) : (
          <View style={styles.imageFallback}>
            <Brand />
          </View>
        )}
        <LinearGradient colors={['transparent', 'rgba(3,18,48,0.72)']} style={styles.cardImageShade} />
        <View style={styles.cardBadge}><TypeIcon color={COLORS.orange} size={14} /><Text style={styles.cardBadgeText}>{meta.label}</Text></View>
        <View style={styles.cardRating}><Star color="#FBBF24" fill="#FBBF24" size={13} /><Text style={styles.cardRatingText}>{item?.rating || item?.averageRating || 'Mới'}</Text></View>
        {onToggleFavorite ? (
          <Pressable
            style={styles.favoriteButton}
            onPress={(event) => { event.stopPropagation?.(); onToggleFavorite(item); }}
            accessibilityLabel={favorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
          >
            {favorite ? <HeartFilled color={COLORS.red} size={21} /> : <Heart color={COLORS.deepBlue} size={21} />}
          </Pressable>
        ) : null}
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>{serviceName(item)}</Text>
        <View style={styles.metaRow}><MapPin color={COLORS.muted} size={14} /><Text style={styles.cardMeta} numberOfLines={1}>{location}</Text></View>
        <View style={styles.cardFooter}>
          <View><Text style={styles.priceLabel}>Giá từ</Text><Text style={styles.price}>{price ? money(price) : 'Liên hệ'}</Text></View>
          <View style={styles.cardArrow}><ChevronRight color={COLORS.white} size={20} /></View>
        </View>
      </View>
    </Pressable>
  );
}

function DestinationCard({ item, onPress }) {
  const [failed, setFailed] = useState(false);
  const image = contentImage(item);
  return (
    <Pressable style={styles.destinationCard} onPress={() => onPress(item)}>
      {image && !failed ? <Image source={{ uri: image }} style={styles.destinationImage} onError={() => setFailed(true)} /> : <LinearGradient colors={[COLORS.deepBlue, COLORS.blue]} style={styles.destinationImage} />}
      <LinearGradient colors={['transparent', 'rgba(3,18,48,0.88)']} style={styles.destinationShade} />
      <View style={styles.destinationCopy}>
        <Text style={styles.destinationName}>{item?.name || 'Điểm đến'}</Text>
        <Text style={styles.destinationCount}>{item?.serviceCount || item?.service_count || 0} dịch vụ</Text>
      </View>
    </Pressable>
  );
}

function GuideCard({ item, onPress, fullWidth = false }) {
  const [failed, setFailed] = useState(false);
  const image = contentImage(item);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={item?.title}
      style={[styles.guideCard, fullWidth && styles.guideCardFullWidth]} onPress={() => onPress(item)}>
      {image && !failed ? <Image source={{ uri: image }} accessibilityLabel={item?.title} style={styles.guideImage} onError={() => setFailed(true)} /> : <LinearGradient colors={[COLORS.deepBlue, '#139DDE']} style={styles.guideImage} />}
      <View style={styles.guideBody}>
        <View style={styles.guideMeta}><BookOpen color={COLORS.orange} size={14} /><Text style={styles.guideCategory}>{item?.category_label || item?.categoryLabel || 'Cẩm nang'}</Text></View>
        <Text style={styles.guideTitle} numberOfLines={2}>{item?.title || 'Kinh nghiệm du lịch'}</Text>
        <Text style={styles.guideExcerpt} numberOfLines={2}>{item?.excerpt || ''}</Text>
        <View style={styles.guideFooter}><Time color={COLORS.muted} size={14} /><Text style={styles.guideReadTime}>{item?.read_time || item?.readTime || 5} phút đọc</Text></View>
      </View>
    </Pressable>
  );
}

function LoginCard({ onLogin, onAuthComplete, request, busy }) {
  const [mode, setMode] = useState('login');
  const [step, setStep] = useState(1);
  const [localBusy, setLocalBusy] = useState(false);
  const [error, setError] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '', dateOfBirth: '', gender: 'male', address: '', otp: '', newPassword: '', confirmNewPassword: '', agree: false });

  const changeMode = (nextMode) => { setMode(nextMode); setStep(1); setError(''); };
  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const sendRegisterOtp = async () => {
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.replace(/\D/g, '');
    if (form.fullName.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(email) || !/^\d{10}$/.test(phone)) return setError('Vui lòng nhập đúng họ tên, email và số điện thoại 10 chữ số.');
    if (form.password.length < 6 || form.password !== form.confirmPassword) return setError('Mật khẩu tối thiểu 6 ký tự và phần xác nhận phải trùng khớp.');
    if (!form.dateOfBirth || !form.address.trim() || !form.agree) return setError('Vui lòng nhập ngày sinh, địa chỉ và đồng ý điều khoản.');
    setLocalBusy(true); setError('');
    try { await request('/auth/register/otp/request', { method: 'POST', body: { email, password: form.password } }); setStep(2); }
    catch (requestError) { setError(requestError.message); }
    finally { setLocalBusy(false); }
  };

  const verifyRegistration = async () => {
    if (!/^\d{6}$/.test(form.otp)) return setError('Mã xác nhận phải gồm 6 chữ số.');
    setLocalBusy(true); setError('');
    try {
      const auth = await request('/auth/register/otp/verify', { method: 'POST', body: { email: form.email.trim().toLowerCase(), otp: form.otp, fullName: form.fullName.trim(), phone: form.phone.replace(/\D/g, ''), gender: form.gender, dateOfBirth: form.dateOfBirth, address: form.address.trim() } });
      await onAuthComplete(auth, form.email);
    } catch (requestError) { setError(requestError.message); }
    finally { setLocalBusy(false); }
  };

  const sendForgotOtp = async () => {
    const email = form.email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Email không hợp lệ.');
    setLocalBusy(true); setError('');
    try { await request('/auth/password/forgot', { method: 'POST', body: { email } }); setStep(2); }
    catch (requestError) { setError(requestError.message); }
    finally { setLocalBusy(false); }
  };

  const resetPassword = async () => {
    if (!/^\d{6}$/.test(form.otp)) return setError('Mã xác nhận phải gồm 6 chữ số.');
    if (form.newPassword.length < 6 || form.newPassword !== form.confirmNewPassword) return setError('Mật khẩu mới tối thiểu 6 ký tự và phần xác nhận phải trùng khớp.');
    setLocalBusy(true); setError('');
    try { const auth = await request('/auth/password/reset', { method: 'POST', body: { email: form.email.trim().toLowerCase(), otp: form.otp, newPassword: form.newPassword } }); await onAuthComplete(auth, form.email); }
    catch (requestError) { setError(requestError.message); }
    finally { setLocalBusy(false); }
  };

  return (
    <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
    <View style={styles.authCard}>
      <LinearGradient colors={[COLORS.deepBlue, COLORS.blue]} style={styles.authVisual}>
        <View style={styles.authIcon}><ShieldCheck color={COLORS.white} size={28} /></View>
        <Brand dark />
        <Text style={styles.authVisualText}>Một tài khoản cho mọi hành trình</Text>
      </LinearGradient>
      <Text style={styles.authTitle}>{mode === 'login' ? 'Đăng nhập tài khoản' : mode === 'register' ? (step === 1 ? 'Tạo tài khoản' : 'Xác nhận email') : (step === 1 ? 'Quên mật khẩu?' : 'Đặt lại mật khẩu')}</Text>
      <Text style={styles.authSubtitle}>{mode === 'login' ? 'Theo dõi đơn, đặt dịch vụ và nhận hỗ trợ ngay trên điện thoại.' : step === 1 ? 'Thông tin được đồng bộ an toàn với website VinTravel.' : `Mã OTP đã được gửi tới ${form.email}.`}</Text>
      {error ? <Text style={styles.authError}>{error}</Text> : null}
      {mode === 'login' ? <>
        <Text style={styles.label}>Email hoặc số điện thoại</Text><TextInput value={identifier} onChangeText={setIdentifier} autoCapitalize="none" keyboardType="email-address" placeholder="user@example.com" style={styles.input} />
        <Text style={styles.label}>Mật khẩu</Text><TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Nhập mật khẩu" style={styles.input} />
        <Pressable accessibilityRole="button" disabled={busy || !identifier || !password} style={[styles.primaryButton, (busy || !identifier || !password) && styles.buttonDisabled]} onPress={async () => {
          setError('');
          try { await onLogin(identifier.trim(), password); }
          catch (loginError) { setError(loginError.message || 'Đăng nhập thất bại. Vui lòng thử lại.'); }
        }}>{busy ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryButtonText}>Đăng nhập</Text>}</Pressable>
        <View style={styles.authLinks}><Pressable onPress={() => changeMode('forgot')}><Text style={styles.authLinkText}>Quên mật khẩu?</Text></Pressable><Pressable onPress={() => changeMode('register')}><Text style={styles.authLinkStrong}>Tạo tài khoản</Text></Pressable></View>
      </> : mode === 'register' && step === 1 ? <>
        <Text style={styles.label}>Họ và tên</Text><TextInput value={form.fullName} onChangeText={(value) => updateForm('fullName', value)} placeholder="Nguyễn Văn A" style={styles.input} />
        <Text style={styles.label}>Email</Text><TextInput value={form.email} onChangeText={(value) => updateForm('email', value)} autoCapitalize="none" keyboardType="email-address" placeholder="email@example.com" style={styles.input} />
        <Text style={styles.label}>Số điện thoại</Text><TextInput value={form.phone} onChangeText={(value) => updateForm('phone', value)} keyboardType="phone-pad" placeholder="0901234567" style={styles.input} />
        <Text style={styles.label}>Mật khẩu</Text><TextInput value={form.password} onChangeText={(value) => updateForm('password', value)} secureTextEntry placeholder="Tối thiểu 6 ký tự" style={styles.input} />
        <Text style={styles.label}>Xác nhận mật khẩu</Text><TextInput value={form.confirmPassword} onChangeText={(value) => updateForm('confirmPassword', value)} secureTextEntry placeholder="Nhập lại mật khẩu" style={styles.input} />
        <Text style={styles.label}>Ngày sinh</Text><TextInput value={form.dateOfBirth} onChangeText={(value) => updateForm('dateOfBirth', value)} placeholder="YYYY-MM-DD" style={styles.input} />
        <Text style={styles.label}>Giới tính</Text><View style={styles.genderRow}>{[['male','Nam'],['female','Nữ'],['other','Khác']].map(([value,label]) => <Pressable key={value} onPress={() => updateForm('gender', value)} style={[styles.genderChip, form.gender === value && styles.genderChipActive]}><Text style={[styles.genderText, form.gender === value && styles.genderTextActive]}>{label}</Text></Pressable>)}</View>
        <Text style={styles.label}>Địa chỉ</Text><TextInput value={form.address} onChangeText={(value) => updateForm('address', value)} placeholder="Địa chỉ liên hệ" style={styles.input} />
        <Pressable style={styles.termsRow} onPress={() => updateForm('agree', !form.agree)}><Ionicons name={form.agree ? 'checkbox' : 'square-outline'} color={form.agree ? COLORS.blue : COLORS.muted} size={22} /><Text style={styles.termsText}>Tôi đồng ý với điều khoản sử dụng và chính sách bảo mật.</Text></Pressable>
        <Pressable disabled={localBusy} style={[styles.primaryButton, localBusy && styles.buttonDisabled]} onPress={sendRegisterOtp}>{localBusy ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryButtonText}>Gửi mã xác nhận</Text>}</Pressable>
        <Pressable style={styles.authBackLink} onPress={() => changeMode('login')}><ArrowLeft color={COLORS.blue} size={16} /><Text style={styles.authLinkStrong}>Quay lại đăng nhập</Text></Pressable>
      </> : mode === 'register' ? <>
        <Text style={styles.label}>Mã OTP 6 số</Text><TextInput value={form.otp} onChangeText={(value) => updateForm('otp', value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="000000" style={[styles.input, styles.otpInput]} />
        <Pressable disabled={localBusy} style={[styles.primaryButton, localBusy && styles.buttonDisabled]} onPress={verifyRegistration}>{localBusy ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryButtonText}>Xác nhận và đăng nhập</Text>}</Pressable>
        <Pressable style={styles.authBackLink} onPress={() => setStep(1)}><ArrowLeft color={COLORS.blue} size={16} /><Text style={styles.authLinkStrong}>Sửa thông tin</Text></Pressable>
      </> : mode === 'forgot' && step === 1 ? <>
        <Text style={styles.label}>Email đã đăng ký</Text><TextInput value={form.email} onChangeText={(value) => updateForm('email', value)} autoCapitalize="none" keyboardType="email-address" placeholder="email@example.com" style={styles.input} />
        <Pressable disabled={localBusy} style={[styles.primaryButton, localBusy && styles.buttonDisabled]} onPress={sendForgotOtp}>{localBusy ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryButtonText}>Gửi mã đặt lại mật khẩu</Text>}</Pressable>
        <Pressable style={styles.authBackLink} onPress={() => changeMode('login')}><ArrowLeft color={COLORS.blue} size={16} /><Text style={styles.authLinkStrong}>Quay lại đăng nhập</Text></Pressable>
      </> : <>
        <Text style={styles.label}>Mã OTP</Text><TextInput value={form.otp} onChangeText={(value) => updateForm('otp', value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="000000" style={[styles.input, styles.otpInput]} />
        <Text style={styles.label}>Mật khẩu mới</Text><TextInput value={form.newPassword} onChangeText={(value) => updateForm('newPassword', value)} secureTextEntry placeholder="Tối thiểu 6 ký tự" style={styles.input} />
        <Text style={styles.label}>Xác nhận mật khẩu mới</Text><TextInput value={form.confirmNewPassword} onChangeText={(value) => updateForm('confirmNewPassword', value)} secureTextEntry placeholder="Nhập lại mật khẩu" style={styles.input} />
        <Pressable disabled={localBusy} style={[styles.primaryButton, localBusy && styles.buttonDisabled]} onPress={resetPassword}>{localBusy ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryButtonText}>Đổi mật khẩu và đăng nhập</Text>}</Pressable>
        <Pressable style={styles.authBackLink} onPress={() => setStep(1)}><ArrowLeft color={COLORS.blue} size={16} /><Text style={styles.authLinkStrong}>Gửi lại email khác</Text></Pressable>
      </>}
      <View style={styles.secureNote}><ShieldCheck color={COLORS.green} size={15} /><Text style={styles.secureNoteText}>Kết nối bảo mật với hệ thống VinTravel</Text></View>
    </View>
    </ScrollView>
  );
}

function BookingPanel({ service, room, token, request, onDone, initialDraft, onRequireLogin }) {
  const type = String(service?.type || service?.serviceType || service?.service_type).toLowerCase();
  const isHotel = type === 'hotel';
  const hasFareOptions = type === 'flight' || type === 'train';
  const isTransport = hasFareOptions || type === 'bus';
  const servicePublicId = serviceId(service);
  const [startDate, setStartDate] = useState(() => initialDraft?.checkIn || initialDraft?.serviceDate || dateFromNow(7));
  const [endDate, setEndDate] = useState(() => initialDraft?.checkOut || dateFromNow(8));
  const [quantity, setQuantity] = useState(() => String(initialDraft?.quantity || 1));
  const [guestsCount, setGuestsCount] = useState(() => String(initialDraft?.adultsCount ?? initialDraft?.guests ?? 1));
  const [childrenCount, setChildrenCount] = useState(() => String(initialDraft?.childrenCount ?? 0));
  const [voucherCode, setVoucherCode] = useState(() => initialDraft?.voucherCode || '');
  const [cabin, setCabin] = useState(() => initialDraft?.cabinClass || '');
  const [fareOptions, setFareOptions] = useState([]);
  const [fareError, setFareError] = useState('');
  const [fareAttempt, setFareAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [quote, setQuote] = useState(null);
  const [availabilityDays, setAvailabilityDays] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState(false);
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0);
  const [submitError, setSubmitError] = useState('');
  const [datePickerTarget, setDatePickerTarget] = useState('checkIn');
  const dateError = bookingDateError(startDate, endDate, isHotel);
  const quoteKey = JSON.stringify([servicePublicId, room?.id, startDate, endDate, quantity, guestsCount, childrenCount, cabin, voucherCode]);
  const currentQuote = quote?.key === quoteKey ? quote.value : null;
  const canSelectFare = !hasFareOptions || fareOptions.some((fare) => fare.cabin === cabin);

  useEffect(() => {
    if (!hasFareOptions || !servicePublicId) return undefined;
    let active = true;
    setFareError('');
    request(`/services/${servicePublicId}/${type}-fares`).then((data) => {
      if (!active) return;
      const options = toList(data).map((fare) => ({
        cabin: fare.cabinClass || fare.cabin_class,
        label: fare.label,
        adultPrice: fare.adultPrice ?? fare.adult_price,
        childPrice: fare.childPrice ?? fare.child_price,
      })).filter((fare) => fare.cabin);
      if (!options.length) throw new Error('Chuyến này chưa có hạng vé khả dụng.');
      setFareOptions(options);
      setCabin((current) => options.some((fare) => fare.cabin === current) ? current : options[0].cabin);
    }).catch((error) => {
      if (active) setFareError(error.message || 'Không tải được giá các hạng vé.');
    });
    return () => { active = false; };
  }, [hasFareOptions, type, servicePublicId, request, fareAttempt]);

  useEffect(() => {
    setAvailabilityDays([]);
    setAvailabilityError(false);
    if (!isHotel || !room?.id || !serviceId(service)) {
      setAvailabilityLoading(false);
      return undefined;
    }
    let active = true;
    setAvailabilityLoading(true);
    const from = dateFromNow(0);
    const to = dateFromNow(90);
    request(`/services/${serviceId(service)}/rooms/${room.id}/availability?from=${from}&to=${to}`)
      .then((data) => { if (active) setAvailabilityDays(toList(data?.days || data)); })
      .catch(() => { if (active) setAvailabilityError(true); })
      .finally(() => { if (active) setAvailabilityLoading(false); });
    return () => { active = false; };
  }, [availabilityAttempt, isHotel, request, room?.id, service]);

  const roomsRequested = Math.max(1, Number(quantity) || 1);
  const canSelectCheckout = useCallback((checkoutDate) => {
    if (!startDate || checkoutDate <= startDate) return false;
    return !availabilityDays.some((day) => day.date >= startDate
      && day.date < checkoutDate && Number(day.remaining || 0) < roomsRequested);
  }, [availabilityDays, roomsRequested, startDate]);

  const selectCalendarDate = (day) => {
    if (datePickerTarget === 'checkIn') {
      if (Number(day.remaining || 0) < roomsRequested) return;
      setStartDate(day.date);
      if (!endDate || endDate <= day.date) {
        const next = availabilityDays.find((candidate) => candidate.date > day.date);
        setEndDate(next?.date || '');
      }
      setDatePickerTarget('checkOut');
      return;
    }
    if (canSelectCheckout(day.date)) setEndDate(day.date);
  };

  const submit = async () => {
    if (submitting.current) return;
    setSubmitError('');
    const adultsRequested = Number(guestsCount);
    const childrenRequested = isTransport ? Number(childrenCount) : 0;
    const guestsRequested = adultsRequested + childrenRequested;
    if (!Number.isInteger(adultsRequested) || adultsRequested < 1
      || !Number.isInteger(childrenRequested) || childrenRequested < 0
      || (isHotel && (!Number.isInteger(Number(quantity)) || Number(quantity) < 1))) {
      setSubmitError(isTransport ? 'Vui lòng nhập số người lớn và trẻ em hợp lệ.' : 'Vui lòng nhập số khách và số phòng hợp lệ.');
      return;
    }
    if (!token) {
      onRequireLogin({
        checkIn: isHotel ? startDate : undefined,
        checkOut: isHotel ? endDate : undefined,
        serviceDate: isHotel ? undefined : startDate,
        guests: guestsRequested, quantity, voucherCode, roomId: room?.id, cabinClass: cabin,
        ...(isTransport ? { adultsCount: adultsRequested, childrenCount: childrenRequested } : {}),
      });
      return;
    }
    if (dateError) {
      setSubmitError(dateError);
      return;
    }
    if (isHotel && !room) {
      setSubmitError('Vui lòng chọn loại phòng còn trống.');
      return;
    }
    if (!canSelectFare) return;
    if (isHotel && room) {
      const maxGuests = Math.max(1, Number(room.maxGuests || room.max_guests || 2));
      if (guestsRequested > roomsRequested * maxGuests) {
        setSubmitError(`${roomsRequested} phòng chỉ phục vụ tối đa ${roomsRequested * maxGuests} khách. Vui lòng tăng số phòng hoặc chọn loại phòng khác.`);
        return;
      }
    }
    submitting.current = true;
    setBusy(true);
    try {
      const payload = {
        service_public_id: servicePublicId,
        room_id: room?.id,
        quantity: isHotel ? roomsRequested : guestsRequested,
        guests_count: guestsRequested,
        ...(isTransport ? { adults_count: adultsRequested, children_count: childrenRequested } : {}),
        ...(isHotel ? { check_in: startDate, check_out: endDate } : { service_date: startDate }),
        cabin_class: hasFareOptions ? cabin : undefined,
        voucher_code: voucherCode.trim() || undefined,
      };
      if (isHotel) {
        const availability = await request(`/services/${servicePublicId}/rooms/${room.id}/availability?from=${encodeURIComponent(startDate)}&to=${encodeURIComponent(endDate)}`);
        const nights = toList(availability?.days || availability).filter((day) => day.date >= startDate && day.date < endDate);
        if (nights.length !== (Date.parse(endDate) - Date.parse(startDate)) / 86400000) {
          throw new Error('Chưa kiểm tra được đủ lịch phòng. Vui lòng thử lại.');
        }
        const unavailableNight = nights.find((day) => Number(day.remaining || 0) < roomsRequested);
        if (unavailableNight) {
          throw new Error(`Phòng đã hết hoặc không đủ số lượng vào ngày ${unavailableNight.date}. Vui lòng chọn khoảng ngày khác.`);
        }
      }
      if (!currentQuote) {
        const price = await request('/checkout/preview', { method: 'POST', body: payload });
        if (payload.voucher_code && !price?.voucher?.valid) {
          throw new Error(price?.voucher?.message || 'Mã giảm giá không áp dụng được cho đơn này.');
        }
        if (!Number.isFinite(price?.totalPrice ?? price?.total_price)) throw new Error('Chưa lấy được giá đặt chỗ.');
        setQuote({ key: quoteKey, value: price });
        return;
      }
      const order = await request('/orders', { method: 'POST', body: {
        ...payload, expected_total_price: currentQuote.totalPrice ?? currentQuote.total_price,
      } });
      onDone(order);
    } catch (error) {
      if (error.code === 'PRICE_CHANGED') setQuote(null);
      setSubmitError(error.message || 'Không thể đặt chỗ. Vui lòng thử lại.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <View style={styles.bookingBox}>
      <Text style={styles.sectionTitle}>Thông tin đặt chỗ</Text>
      {hasFareOptions && <>
        <Text style={styles.label}>{type === 'train' ? 'Loại chỗ' : 'Hạng vé'}</Text>
        {fareError ? <Pressable accessibilityRole="button" onPress={() => setFareAttempt((value) => value + 1)}>
          <Text style={styles.formError}>{fareError} Nhấn để thử lại.</Text>
        </Pressable> : !fareOptions.length ? <ActivityIndicator color={COLORS.blue} /> : fareOptions.map((fare) => (
          <Pressable key={fare.cabin} accessibilityRole="button" accessibilityState={{ selected: cabin === fare.cabin }}
            style={[styles.roomOption, cabin === fare.cabin && styles.roomOptionActive]} onPress={() => setCabin(fare.cabin)}>
            <View style={styles.roomOptionTop}><Text style={styles.roomName}>{fare.label}</Text>
              <Text style={styles.roomPrice}>{money(fare.adultPrice)}/người lớn</Text></View>
            {fare.childPrice != null && <Text style={styles.listText}>Trẻ em: {money(fare.childPrice)}/vé</Text>}
          </Pressable>
        ))}
      </>}
      {isHotel ? <View style={styles.dateRow}>
        <View style={styles.dateField}>
          <Text style={styles.label}>Nhận phòng</Text>
          <Pressable onPress={() => setDatePickerTarget('checkIn')} style={[styles.input, styles.dateSelect, datePickerTarget === 'checkIn' && styles.dateSelectActive]}><CalendarDays color={COLORS.blue} size={17} /><Text style={styles.dateSelectText}>{startDate}</Text></Pressable>
        </View>
        <View style={styles.dateField}>
          <Text style={styles.label}>Trả phòng</Text>
          <Pressable onPress={() => setDatePickerTarget('checkOut')} style={[styles.input, styles.dateSelect, datePickerTarget === 'checkOut' && styles.dateSelectActive]}><CalendarDays color={COLORS.orange} size={17} /><Text style={styles.dateSelectText}>{endDate}</Text></Pressable>
        </View>
      </View> : <>
        <Text style={styles.label}>Ngày sử dụng dịch vụ</Text>
        <TextInput accessibilityLabel="Ngày sử dụng dịch vụ" value={startDate} onChangeText={setStartDate}
          placeholder="YYYY-MM-DD" maxLength={10} style={styles.input} />
      </>}
      {isHotel ? (
        <View style={styles.availabilityBox}>
          <View style={styles.availabilityHeadingRow}><Text style={styles.availabilityHeading}>{datePickerTarget === 'checkIn' ? 'Chọn ngày nhận phòng' : 'Chọn ngày trả phòng'}</Text>{availabilityLoading ? <ActivityIndicator color={COLORS.blue} size="small" /> : null}</View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateChipRow}>
            {availabilityDays.map((day) => {
              const unavailable = datePickerTarget === 'checkIn'
                ? Number(day.remaining || 0) < roomsRequested
                : !canSelectCheckout(day.date);
              const selectedDate = datePickerTarget === 'checkIn' ? startDate : endDate;
              const date = new Date(`${day.date}T00:00:00`);
              return <Pressable key={day.date} disabled={unavailable} onPress={() => selectCalendarDate(day)} style={[styles.dateChip, unavailable && styles.dateChipDisabled, selectedDate === day.date && styles.dateChipSelected]}><Text style={[styles.dateChipWeekday, selectedDate === day.date && styles.dateChipSelectedText]}>{date.toLocaleDateString('vi-VN', { weekday: 'short' })}</Text><Text style={[styles.dateChipDay, selectedDate === day.date && styles.dateChipSelectedText]}>{date.getDate()}/{date.getMonth() + 1}</Text><Text style={[styles.dateChipRemaining, unavailable && styles.dateChipUnavailableText]}>{unavailable ? 'Hết/chặn' : `Còn ${day.remaining}`}</Text></Pressable>;
            })}
          </ScrollView>
          {availabilityError ? (
            <Pressable accessibilityRole="button" onPress={() => setAvailabilityAttempt((value) => value + 1)}>
              <Text style={styles.formError}>Chưa tải được lịch phòng. Nhấn để thử lại.</Text>
            </Pressable>
          ) : !availabilityLoading && availabilityDays.length > 0 && (
            <Text style={styles.availabilityHint}>Ngày mờ là ngày hết phòng hoặc không thể tạo khoảng lưu trú hợp lệ.</Text>
          )}
        </View>
      ) : null}
      {isHotel ? <>
        <Text style={styles.label}>Số phòng</Text>
        <TextInput value={quantity} onChangeText={setQuantity} keyboardType="number-pad" style={styles.input} />
      </> : null}
      <Text style={styles.label}>{isTransport ? 'Số người lớn' : 'Số khách'}</Text>
      <TextInput accessibilityLabel={isTransport ? 'Số người lớn' : 'Số khách'}
        value={guestsCount} onChangeText={setGuestsCount} keyboardType="number-pad" style={styles.input} />
      {isTransport && <>
        <Text style={styles.label}>Số trẻ em</Text>
        <TextInput accessibilityLabel="Số trẻ em" value={childrenCount} onChangeText={setChildrenCount}
          keyboardType="number-pad" style={styles.input} />
      </>}
      {dateError ? <Text style={styles.formError}>{dateError}</Text> : null}
      {submitError ? <Text accessibilityLiveRegion="polite" style={styles.formError}>{submitError}</Text> : null}
      <Text style={styles.label}>Mã giảm giá</Text>
      <TextInput value={voucherCode} onChangeText={setVoucherCode} autoCapitalize="characters" placeholder="Không bắt buộc" style={styles.input} />
      {currentQuote ? (
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Tổng giá đặt chỗ</Text>
          <Text style={styles.totalValue}>{money(currentQuote.totalPrice ?? currentQuote.total_price)}</Text>
        </View>
      ) : null}
      <Pressable accessibilityRole="button" style={[styles.primaryButton, (busy || Boolean(dateError) || !canSelectFare) && styles.buttonDisabled]}
        disabled={busy || Boolean(dateError) || !canSelectFare} onPress={submit}>
        {busy ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryButtonText}>{!token ? 'Đăng nhập để tiếp tục đặt chỗ' : currentQuote ? 'Đặt chỗ' : 'Kiểm tra giá và chỗ trống'}</Text>}
      </Pressable>
    </View>
  );
}

function DetailView({ item, token, request, onBack, onBooked, favorite, onToggleFavorite, initialDraft, onRequireLogin, onOpenAr }) {
  const image = serviceImage(item);
  const gallery = (Array.isArray(item?.images) ? item.images : []).map(catalogImageUrl).filter(Boolean);
  const [imageFailed, setImageFailed] = useState(false);
  const isHotel = String(item?.type || item?.serviceType || item?.service_type).toLowerCase() === 'hotel';
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const destination = getCoordinates(item);

  const openServiceDirections = () => openDirections(destination);

  useEffect(() => setImageFailed(false), [image]);

  useEffect(() => {
    if (!isHotel) return undefined;
    let active = true;
    setRoomsLoading(true);
    request(`/services/${serviceId(item)}/rooms`)
      .then((data) => {
        if (!active) return;
        const nextRooms = toList(data);
        setRooms(nextRooms);
        setSelectedRoom(nextRooms.find((room) => String(room.id) === String(initialDraft?.roomId) && Number(room.available || 0) > 0)
          || nextRooms.find((room) => Number(room.available || 0) > 0) || null);
      })
      .catch(() => active && setRooms([]))
      .finally(() => active && setRoomsLoading(false));
    return () => { active = false; };
  }, [isHotel, item, request, initialDraft?.roomId]);

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.detailHeader}>
        <Pressable accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack} style={styles.backButton}><ArrowLeft color={COLORS.deepBlue} size={22} /></Pressable>
        <Brand />
        <Pressable onPress={() => onToggleFavorite(item)} style={styles.backButton}>
          {favorite ? <HeartFilled color={COLORS.red} size={22} /> : <Heart color={COLORS.deepBlue} size={22} />}
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.detailContent}>
        {image && !imageFailed ? <Image source={{ uri: String(image) }} style={styles.heroImage} onError={() => setImageFailed(true)} /> : <View style={[styles.heroImage, styles.imageFallback]}><Text style={styles.imageFallbackText}>VinTravel</Text></View>}
        {gallery.length > 1 ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.detailGallery}>{gallery.map((uri, index) => <Image key={`${uri}-${index}`} source={{ uri }} style={styles.detailGalleryImage} />)}</ScrollView> : null}
        <View style={styles.detailCard}>
          <View style={styles.chip}><Sparkles color={COLORS.orange} size={13} /><Text style={styles.chipText}>{typeMeta(item).label}</Text></View>
          <Text style={styles.detailTitle}>{serviceName(item)}</Text>
          <View style={styles.metaRow}><MapPin color={COLORS.orange} size={15} /><Text style={styles.cardMeta}>{item?.location || item?.city || item?.address || 'Việt Nam'}</Text></View>
          {destination ? (
            <View style={styles.directionActions}>
              {supportsArDirections && <Pressable accessibilityRole="button" accessibilityLabel="Chỉ hướng bằng AR"
                style={styles.arDirectionsButton} onPress={() => onOpenAr(destination, serviceName(item))}>
                <Compass color={COLORS.white} size={19} />
                <Text style={styles.arDirectionsText}>Chỉ hướng bằng AR</Text>
              </Pressable>}
              <Pressable accessibilityRole="button" accessibilityLabel="Mở bản đồ và chỉ đường"
                style={styles.mapDirectionsButton} onPress={openServiceDirections}>
                <MapPin color={COLORS.blue} size={17} />
                <Text style={styles.mapDirectionsText}>Mở bản đồ và chỉ đường</Text>
              </Pressable>
            </View>
          ) : null}
          <Text style={styles.detailPrice}>{money(item?.salePrice || item?.priceFrom || item?.price || item?.minPrice)}</Text>
          <Text style={styles.description}>{item?.description || 'Dịch vụ được cung cấp bởi đối tác đã xác minh trên VinTravel.'}</Text>
          <View style={styles.detailFacts}>
            <View style={styles.detailFact}><Star color="#FBBF24" size={17} /><Text style={styles.detailFactText}>{item?.rating || 0} ({item?.reviewCount || item?.review_count || 0} đánh giá)</Text></View>
            <View style={styles.detailFact}><ShieldCheck color={COLORS.green} size={17} /><Text style={styles.detailFactText}>{item?.partnerName || item?.partner_name || 'Đối tác VinTravel đã xác minh'}</Text></View>
          </View>
          {(item?.originCity || item?.origin_city || item?.destinationCity || item?.destination_city) ? (
            <View style={styles.routeInfoCard}>
              <View><Text style={styles.routeCity}>{item?.originCity || item?.origin_city}</Text><Text style={styles.routeTime}>{item?.departureTime || item?.departure_time || 'Theo lịch'}</Text></View>
              <View style={styles.routeMiddle}><Plane color={COLORS.blue} size={18} /><View style={styles.routeHorizontalLine} /></View>
              <View style={styles.routeEnd}><Text style={styles.routeCity}>{item?.destinationCity || item?.destination_city}</Text><Text style={styles.routeTime}>{item?.arrivalTime || item?.arrival_time || item?.duration || ''}</Text></View>
            </View>
          ) : null}
          {Array.isArray(item?.amenities) && item.amenities.length ? <View style={styles.detailListBlock}><Text style={styles.detailListTitle}>Tiện ích</Text><View style={styles.detailTagWrap}>{item.amenities.map((value) => <View key={String(value)} style={styles.detailTag}><Checkmark color={COLORS.green} size={14} /><Text style={styles.detailTagText}>{String(value)}</Text></View>)}</View></View> : null}
          {Array.isArray(item?.includes) && item.includes.length ? <View style={styles.detailListBlock}><Text style={styles.detailListTitle}>Dịch vụ bao gồm</Text>{item.includes.map((value) => <View key={String(value)} style={styles.includedRow}><Checkmark color={COLORS.green} size={16} /><Text style={styles.detailFactText}>{String(value)}</Text></View>)}</View> : null}
        </View>
        {isHotel ? (
          <View style={styles.roomBox}>
            <Text style={styles.sectionTitle}>Chọn loại phòng</Text>
            {roomsLoading ? <ActivityIndicator color={COLORS.blue} /> : rooms.length ? rooms.map((room) => {
              const available = Number(room.available || 0);
              const active = selectedRoom?.id === room.id;
              return (
                <Pressable
                  key={String(room.id)}
                  disabled={available <= 0}
                  onPress={() => setSelectedRoom(room)}
                  style={[styles.roomOption, active && styles.roomOptionActive, available <= 0 && styles.roomOptionDisabled]}
                >
                  <View style={styles.roomOptionTop}>
                    <Text style={styles.roomName}>{room.roomType || room.room_type || room.type || 'Phòng tiêu chuẩn'}</Text>
                    <Text style={styles.roomPrice}>{money(room.price)}/đêm</Text>
                  </View>
                  <Text style={styles.cardMeta}>
                    Tối đa {room.maxGuests || room.max_guests || 2} khách · {available > 0 ? `Còn ${available} phòng` : 'Hết phòng'}
                  </Text>
                </Pressable>
              );
            }) : <Text style={styles.notice}>Khách sạn chưa cấu hình phòng có thể đặt.</Text>}
          </View>
        ) : null}
        <BookingPanel service={item} room={selectedRoom} token={token} request={request} onDone={onBooked}
          initialDraft={initialDraft} onRequireLogin={onRequireLogin} />
      </ScrollView>

    </SafeAreaView>
  );
}

function GuideGalleryImage({ uri, title }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <Image source={{ uri }} accessibilityLabel={title}
    style={styles.guideGalleryImage} onError={() => setFailed(true)} />;
}

function GuideDetailView({ item, onBack }) {
  const [failed, setFailed] = useState(false);
  const image = contentImage(item);
  const sections = Array.isArray(item?.sections) ? item.sections : [];
  const gallery = [...new Set((Array.isArray(item?.gallery) ? item.gallery : []).map(catalogImageUrl))]
    .filter(uri => uri && uri !== image);
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.detailHeader}>
        <Pressable onPress={onBack} style={styles.backButton}><ArrowLeft color={COLORS.deepBlue} size={22} /></Pressable>
        <Brand />
        <View style={styles.backSpacer} />
      </View>
      <ScrollView contentContainerStyle={styles.guideDetailContent}>
        {image && !failed ? <Image source={{ uri: image }} style={styles.guideHeroImage} onError={() => setFailed(true)} /> : <LinearGradient colors={[COLORS.deepBlue, COLORS.blue]} style={styles.guideHeroImage} />}
        <View style={styles.guideDetailCard}>
          <View style={styles.guideMeta}><BookOpen color={COLORS.orange} size={15} /><Text style={styles.guideCategory}>{item?.category_label || item?.categoryLabel || 'Cẩm nang du lịch'}</Text></View>
          <Text style={styles.guideDetailTitle}>{item?.title}</Text>
          <View style={styles.guideAuthorRow}>
            <Text style={styles.guideAuthor}>{item?.author_name || item?.authorName || item?.author?.name || 'VinTravel'}</Text>
            <Text style={styles.guideReadTime}>• {item?.read_time || item?.readTime || 5} phút đọc</Text>
          </View>
          {item?.excerpt ? <Text style={styles.guideLead}>{item.excerpt}</Text> : null}
          {sections.length ? sections.map((section, index) => (
            <View key={`${section?.heading || 'section'}-${index}`} style={styles.guideSection}>
              <Text style={styles.guideSectionHeading}>{section?.heading || `Phần ${index + 1}`}</Text>
              <Text style={styles.guideSectionBody}>{section?.body || ''}</Text>
            </View>
          )) : <Text style={styles.guideSectionBody}>Nội dung bài viết đang được cập nhật.</Text>}
          {gallery.map(uri => <GuideGalleryImage key={uri} uri={uri} title={item?.title} />)}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  const [tab, setTab] = useState('home');
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [homeHotels, setHomeHotels] = useState([]);
  const [homeTours, setHomeTours] = useState([]);
  const [homeActivities, setHomeActivities] = useState([]);
  const [homeTransport, setHomeTransport] = useState([]);
  const [guides, setGuides] = useState([]);
  const [guideLibrary, setGuideLibrary] = useState({ items: [], page: -1, pages: 0 });
  const [guideLibraryLoading, setGuideLibraryLoading] = useState(false);
  const [guideLibraryError, setGuideLibraryError] = useState('');
  const [vouchers, setVouchers] = useState([]);
  const [selectedVoucherId, setSelectedVoucherId] = useState(null);
  const [banners, setBanners] = useState([]);
  const [currentBanner, setCurrentBanner] = useState(0);
  const [bannerImageFailed, setBannerImageFailed] = useState(false);
  const [results, setResults] = useState([]);
  const [orders, setOrders] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState('hotel');
  const [searchStay, setSearchStay] = useState(null);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState(null);
  const [selectedBookingDraft, setSelectedBookingDraft] = useState(null);
  const [selectedGuide, setSelectedGuide] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [holdNow, setHoldNow] = useState(Date.now);
  const [tripInitialId, setTripInitialId] = useState('');
  const [tripSaving, setTripSaving] = useState(false);
  const [accountPage, setAccountPage] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [supportForm, setSupportForm] = useState({ subject: '', body: '' });
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [savedAr, setSavedAr] = useState(null);
  const [activeAr, setActiveAr] = useState(null);
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '', address: '' });
  const [paymentQr, setPaymentQr] = useState(null);
  const [paymentData, setPaymentData] = useState(null);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentQrFailed, setPaymentQrFailed] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: '5', comment: '' });
  const [notice, setNotice] = useState('');
  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [nearbyRadius, setNearbyRadius] = useState(25);
  const [filterOpen, setFilterOpen] = useState(false);
  const [minPrice, setMinPrice] = useState('0');
  const [maxPrice, setMaxPrice] = useState('10000000');
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('popular');
  const [radiusKm, setRadiusKm] = useState(50);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [homeSearchType, setHomeSearchType] = useState('hotel');
  const [homeDestination, setHomeDestination] = useState('');
  const [homeOrigin, setHomeOrigin] = useState('');
  const [homeCheckIn, setHomeCheckIn] = useState(() => dateFromNow(7));
  const [homeCheckOut, setHomeCheckOut] = useState(() => dateFromNow(8));
  const [homeGuests, setHomeGuests] = useState('1');
  const [assistantInput, setAssistantInput] = useState('');
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantError, setAssistantError] = useState('');
  const [assistantViewport, setAssistantViewport] = useState(null);
  const [bookingLogin, setBookingLogin] = useState(false);
  const assistantScroll = useRef(null);
  const assistantSending = useRef(false);
  const assistantFollowLatest = useRef(true);
  const assistantReturnTab = useRef('account');
  const [assistantMessages, setAssistantMessages] = useState([
    { role: 'bot', text: 'Xin chào! Tôi là trợ lý du lịch thông minh VinTravel. Hãy nhập điểm đến, ngân sách hoặc số ngày để tôi gợi ý từ dữ liệu thật.' },
  ]);
  const assistantOpen = tab === 'account' && accountPage === 'assistant' && !selected;
  useEffect(() => {
    if (Platform.OS !== 'web' || !assistantOpen) return undefined;
    const viewport = globalThis.visualViewport;
    if (!viewport) return undefined;
    const update = () => setAssistantViewport(Math.round(viewport.height));
    update();
    viewport.addEventListener('resize', update);
    return () => viewport.removeEventListener('resize', update);
  }, [assistantOpen]);

  useEffect(() => {
    if (!supportsArDirections) return;
    let active = true;
    AsyncStorage.getItem(SAVED_AR_DESTINATION).then((raw) => {
      const saved = raw ? JSON.parse(raw) : null;
      const coordinates = getCoordinates(saved?.destination);
      if (active && coordinates && typeof saved.name === 'string') {
        setSavedAr((current) => current || { destination: coordinates, name: saved.name });
      }
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const openAr = (destination, name) => {
    const target = { destination, name };
    setActiveAr(target);
    setSavedAr(target);
    AsyncStorage.setItem(SAVED_AR_DESTINATION, JSON.stringify(target)).catch(() => {});
  };

  const orderHoldEnd = Date.parse(selectedOrder?.holdExpiresAt || selectedOrder?.hold_expires_at || '');
  const holdSeconds = Number.isFinite(orderHoldEnd) ? Math.max(0, Math.ceil((orderHoldEnd - holdNow) / 1000)) : null;
  const holdExpired = holdSeconds === 0;
  useEffect(() => {
    if (!Number.isFinite(orderHoldEnd) || holdExpired) return;
    setHoldNow(Date.now());
    const timer = setInterval(() => setHoldNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [orderHoldEnd, holdExpired]);

  const request = useCallback(async (path, options = {}) => {
    const method = options.method || 'GET';
    const publicRequest = method === 'GET' && (
      path.startsWith('/services')
      || path.startsWith('/banners')
      || path.startsWith('/destinations')
      || path.startsWith('/promotions')
      || path.startsWith('/vouchers')
      || path.startsWith('/guides')
    );
    const callApi = (accessToken) => fetch(API_URL + path, {
        method,
        headers: {
          Accept: options.pdf ? 'application/pdf, application/json' : 'application/json',
          ...(!options.form ? { 'Content-Type': 'application/json' } : {}),
          ...(accessToken && !publicRequest ? { Authorization: 'Bearer ' + accessToken } : {}),
          ...(options.headers || {}),
        },
        body: options.form ?? (options.body ? JSON.stringify(options.body) : undefined),
      });

    let response = await callApi(token);

    // Access token hết hạn: dùng refresh token trong SecureStore rồi thử lại đúng một lần.
    if (response.status === 401 && token && !publicRequest && path !== '/auth/login' && path !== '/auth/refresh') {
      const refreshToken = await secureGet(REFRESH_TOKEN_KEY);
      if (refreshToken) {
        const refreshResponse = await fetch(API_URL + '/auth/refresh', {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
        if (refreshResponse.ok) {
          const refreshPayload = unwrap(await refreshResponse.json());
          const newAccess = refreshPayload?.accessToken || refreshPayload?.access_token || refreshPayload?.token;
          const newRefresh = refreshPayload?.refreshToken || refreshPayload?.refresh_token || refreshToken;
          if (newAccess) {
            await secureSet(ACCESS_TOKEN_KEY, newAccess);
            await secureSet(REFRESH_TOKEN_KEY, newRefresh);
            setToken(newAccess);
            response = await callApi(newAccess);
          }
        }
      }
    }

    if (options.pdf && response.ok) {
      if (!response.headers.get('content-type')?.startsWith('application/pdf')) {
        throw new Error('Máy chủ chưa trả phiếu PDF hợp lệ.');
      }
      return response.arrayBuffer();
    }

    const text = await response.text();
    let payload = null;
    try { payload = text ? JSON.parse(text) : null; } catch { payload = text; }
    if (!response.ok) {
      const message = payload?.message || payload?.error || 'Yêu cầu thất bại (' + response.status + ')';
      if (response.status === 401 && token && !publicRequest && path !== '/auth/login') {
        await secureRemove(ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY);
        await AsyncStorage.removeItem('vintravel.user');
        setToken(null);
        setUser(null);
        setOrders([]);
      }
      const requestError = new Error(message);
      requestError.status = response.status;
      requestError.code = payload?.code;
      throw requestError;
    }
    return unwrap(payload);
  }, [token]);

  const trackedOrderId = selectedOrder?.publicId || selectedOrder?.public_id;
  const trackedPaymentStatus = selectedOrder?.paymentStatus || selectedOrder?.payment_status;
  useEffect(() => {
    if (!trackedOrderId || trackedPaymentStatus !== 'submitted') return;
    let active = true;
    const timer = setInterval(async () => {
      try {
        const latest = await request('/orders/' + trackedOrderId);
        if (active && latest && (latest.paymentStatus || latest.payment_status) !== 'submitted') {
          setSelectedOrder((current) => (current?.publicId || current?.public_id) === trackedOrderId ? latest : current);
        }
      } catch {
        // Keep the current order visible during a temporary connection issue.
      }
    }, 10000);
    return () => { active = false; clearInterval(timer); };
  }, [request, trackedOrderId, trackedPaymentStatus]);

  const loadFeatured = useCallback(async () => {
    try {
      const data = await request('/services/featured');
      const featuredItems = toList(data);
      if (featuredItems.length) {
        setFeatured(featuredItems);
      } else {
        const fallback = await request('/services?size=8');
        setFeatured(toList(fallback));
      }
      setNotice('');
    } catch {
      setNotice('Chưa kết nối được VinTravel để tải dịch vụ. Bạn vẫn có thể mở điểm đến AR đã lưu.');
    }
  }, [request]);

  const loadHomeContent = useCallback(async () => {
    const responses = await Promise.allSettled([
      request('/destinations'),
      request('/services?type=hotel&size=8'),
      request('/services?type=tour&size=8'),
      request('/services?type=activity&size=8'),
      request('/services?type=flight&size=4'),
      request('/guides?size=5'),
      request('/vouchers'),
    ]);
    if (responses[0].status === 'fulfilled') setDestinations(toList(responses[0].value));
    if (responses[1].status === 'fulfilled') setHomeHotels(toList(responses[1].value));
    if (responses[2].status === 'fulfilled') setHomeTours(toList(responses[2].value));
    if (responses[3].status === 'fulfilled') setHomeActivities(toList(responses[3].value));
    if (responses[4].status === 'fulfilled') setHomeTransport(toList(responses[4].value));
    if (responses[5].status === 'fulfilled') setGuides(toList(responses[5].value));
    if (responses[6].status === 'fulfilled') setVouchers(toList(responses[6].value));
  }, [request]);

  const loadGuideLibrary = async (page = 0) => {
    if (guideLibraryLoading) return;
    setGuideLibraryLoading(true);
    setGuideLibraryError('');
    try {
      const result = await request('/guides?size=12&page=' + page);
      const items = toList(result);
      setGuideLibrary(previous => ({
        items: page === 0 ? items : previous.items.concat(items),
        page,
        pages: Number(result?.totalPages ?? result?.total_pages ?? 1),
      }));
    } catch {
      setGuideLibraryError('Không tải được cẩm nang. Vui lòng thử lại.');
    } finally {
      setGuideLibraryLoading(false);
    }
  };

  const loadBanners = useCallback(async () => {
    try {
      const data = await request('/banners');
      const items = toList(data).filter((item) => item?.active !== false && serviceImage(item));
      setBanners(items);
      setCurrentBanner((current) => items.length ? Math.min(current, items.length - 1) : 0);
    } catch {
      // Banner là nội dung tăng cường; khối giới thiệu tĩnh là fallback an toàn.
      setBanners([]);
    }
  }, [request]);

  const loadOrders = useCallback(async () => {
    if (!token) return;
    try {
      const data = await request('/orders/me');
      setOrders(toList(data));
    } catch (error) {
      if (error.status !== 401 && error.status !== 403) setNotice(error.message);
    }
  }, [request, token]);

  const loadUserData = useCallback(async () => {
    if (!token) return;
    const results = await Promise.allSettled([
      request('/users/me'),
      request('/favorites/me'),
      request('/notifications/me'),
      request('/chat/conversations'),
      request('/support/tickets/me'),
      request('/reviews/me'),
    ]);
    if (results[0].status === 'fulfilled') {
      const profile = results[0].value;
      setUser(profile);
      setProfileForm({
        fullName: profile?.fullName || profile?.full_name || '',
        phone: profile?.phone || '',
        address: profile?.address || '',
      });
      await AsyncStorage.setItem('vintravel.user', JSON.stringify(profile));
    }
    if (results[1].status === 'fulfilled') setFavorites(toList(results[1].value));
    if (results[2].status === 'fulfilled') setNotifications(toList(results[2].value));
    if (results[3].status === 'fulfilled') setConversations(toList(results[3].value));
    if (results[4].status === 'fulfilled') setTickets(toList(results[4].value));
    if (results[5].status === 'fulfilled') setMyReviews(toList(results[5].value));
  }, [request, token]);

  useEffect(() => {
    (async () => {
      const savedToken = await secureGet(ACCESS_TOKEN_KEY);
      const savedUser = await AsyncStorage.getItem('vintravel.user');
      if (savedToken) setToken(savedToken);
      if (savedUser) setUser(JSON.parse(savedUser));
      await Promise.all([loadFeatured(), loadBanners(), loadHomeContent()]);
      setLoading(false);
    })();
  }, [loadFeatured, loadBanners, loadHomeContent]);

  useEffect(() => {
    setBannerImageFailed(false);
  }, [currentBanner]);

  useEffect(() => {
    if (banners.length < 2) return undefined;
    const timer = setInterval(() => {
      setCurrentBanner((current) => (current + 1) % banners.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [banners.length]);

  useEffect(() => {
    if (token) Promise.all([loadOrders(), loadUserData()]);
  }, [token, loadOrders, loadUserData]);

  useEffect(() => {
    if (!token || Platform.OS === 'web' || !Device.isDevice) return undefined;
    let active = true;
    (async () => {
      try {
        const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
        if (!projectId) return;
        const currentPermission = await Notifications.getPermissionsAsync();
        const permission = currentPermission.status === 'granted'
          ? currentPermission
          : await Notifications.requestPermissionsAsync();
        if (!active || permission.status !== 'granted') return;

        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('booking-updates', {
            name: 'Cập nhật đặt chỗ',
            importance: Notifications.AndroidImportance.HIGH,
            sound: 'default',
          });
        }

        const expoToken = await Notifications.getExpoPushTokenAsync({ projectId });
        if (!active || !expoToken.data) return;
        await request('/notifications/push-token', {
          method: 'POST',
          body: {
            token: expoToken.data,
            platform: Platform.OS,
            deviceId: Device.modelId || Device.modelName || 'mobile',
          },
        });
      } catch (error) {
        console.warn('[Push] Không đăng ký được thiết bị:', error.message);
      }
    })();

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const link = response.notification.request.content.data?.link || '';
      if (String(link).includes('/orders')) {
        setTab('orders');
        setSelectedOrder(null);
      } else if (String(link).includes('/messages')) {
        setTab('account');
        setAccountPage('messages');
      } else {
        setTab('account');
        setAccountPage('notifications');
      }
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, [token, request]);

  const completeAuth = async (auth, fallbackIdentifier = '') => {
      const authData = auth?.data || auth;
      const nextToken = authData?.accessToken || authData?.access_token || authData?.token;
      const nextRefreshToken = authData?.refreshToken || authData?.refresh_token;
      const nextUser = authData?.user || authData?.account || { email: fallbackIdentifier, name: fallbackIdentifier };
      if (!nextToken) throw new Error('Backend không trả accessToken.');
      await secureSet(ACCESS_TOKEN_KEY, nextToken);
      if (nextRefreshToken) await secureSet(REFRESH_TOKEN_KEY, nextRefreshToken);
      await AsyncStorage.setItem('vintravel.user', JSON.stringify(nextUser));
      setToken(nextToken);
      setUser(nextUser);
      if (bookingLogin) setBookingLogin(false);
      else setTab('home');
  };

  const login = async (identifier, password) => {
    setBusy(true);
    try {
      const auth = await request('/auth/login', { method: 'POST', body: { identifier, password } });
      await completeAuth(auth, identifier);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await secureRemove(ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY);
    await AsyncStorage.removeItem('vintravel.user');
    setToken(null);
    setUser(null);
    setOrders([]);
    setFavorites([]);
    setNotifications([]);
    setConversations([]);
    setTickets([]);
    setMyReviews([]);
    setAccountPage(null);
    setTab('home');
  };

  const isFavorite = useCallback((item) => favorites.some((favorite) => String(serviceId(favorite)) === String(serviceId(item))), [favorites]);

  const toggleFavorite = async (item) => {
    if (!token) {
      showFeedback('Cần đăng nhập', 'Đăng nhập để lưu dịch vụ yêu thích.');
      setTab('account');
      return;
    }
    const id = serviceId(item);
    const exists = isFavorite(item);
    try {
      await request('/favorites/' + encodeURIComponent(id), { method: exists ? 'DELETE' : 'POST' });
      setFavorites((current) => exists
        ? current.filter((favorite) => String(serviceId(favorite)) !== String(id))
        : [item, ...current]);
    } catch (error) {
      showFeedback('Không thể cập nhật', error.message);
    }
  };

  const openOrder = async (order) => {
    try {
      const detail = await request('/orders/' + (order.publicId || order.public_id || order.id));
      setSelectedOrder(detail);
      setPaymentQr(null);
      setPaymentData(null);
      setPaymentError('');
      setPaymentQrFailed(false);
      setReviewForm({ rating: '5', comment: '' });
    } catch (error) {
      showFeedback('Không mở được đơn', error.message);
    }
  };

  const cancelOrder = async () => {
    if (!selectedOrder) return;
    try {
      await request('/orders/' + (selectedOrder.publicId || selectedOrder.public_id) + '/cancel', { method: 'POST', body: { reason: 'Người dùng hủy trên ứng dụng mobile' } });
      showFeedback('Đã hủy đặt chỗ', 'Trạng thái đơn đã được cập nhật.');
      setSelectedOrder(null);
      await loadOrders();
    } catch (error) {
      showFeedback('Không thể hủy đơn', error.message);
    }
  };

  const submitPayment = async () => {
    if (paymentBusy || !paymentData) return;
    setPaymentBusy(true);
    try {
      const updated = await request('/orders/' + (selectedOrder.publicId || selectedOrder.public_id) + '/payment-submitted', { method: 'POST' });
      setSelectedOrder(updated);
      showFeedback('Đã gửi xác nhận', 'Quản trị viên sẽ kiểm tra giao dịch và xác nhận đặt chỗ.');
      await loadOrders();
    } catch (error) {
      showFeedback('Không thể xác nhận', error.message);
    } finally {
      setPaymentBusy(false);
    }
  };

  const choosePaymentMethod = async (method) => {
    if (!selectedOrder || paymentBusy) return;
    if (method === paymentQr && paymentData && !paymentError && !paymentQrFailed) return;
    setPaymentQr(method);
    setPaymentBusy(true);
    setPaymentError('');
    setPaymentQrFailed(false);
    setPaymentData(null);
    try {
      const currentStatus = String(paymentData?.status || '').toLowerCase();
      const currentTransactionId = paymentData?.transactionId || paymentData?.transaction_id;
      if (currentTransactionId && ['pending', 'processing'].includes(currentStatus) && paymentData?.method !== method) {
        await request('/payments/cancel', {
          method: 'POST',
          body: { transactionId: currentTransactionId, reason: 'switch-payment-method' },
        });
      }
      const payment = await request('/payments/initiate', {
        method: 'POST',
        body: {
          orderPublicId: selectedOrder.publicId || selectedOrder.public_id,
          method,
        },
      });
      if (!(payment?.transactionId || payment?.transaction_id)) throw new Error('Không thể tạo giao dịch.');
      setPaymentData(payment);
    } catch (error) {
      setPaymentError(error.message || 'Không thể tạo thanh toán. Vui lòng thử lại.');
    } finally {
      setPaymentBusy(false);
    }
  };

  const paymentImageUrl = apiMediaUrl(paymentData?.qrCodeUrl || paymentData?.qr_code_url);
  const paymentCheckout = paymentData?.checkoutUrl || paymentData?.checkout_url;
  const paymentBank = paymentData?.bankAccount || paymentData?.bank_account;
  const paymentDemo = paymentData?.provider === 'demo';
  const canReportPayment = !paymentBusy && !paymentCheckout && (
    Boolean(paymentBank) || (paymentDemo && Boolean(paymentImageUrl) && !paymentQrFailed)
  );

  const submitReview = async () => {
    try {
      await request('/reviews', { method: 'POST', body: {
        servicePublicId: selectedOrder.servicePublicId || selectedOrder.service_public_id,
        orderPublicId: selectedOrder.publicId || selectedOrder.public_id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment.trim(),
      } });
      showFeedback('Cảm ơn bạn', 'Đánh giá đã được ghi nhận.');
      setReviewForm({ rating: '5', comment: '' });
    } catch (error) {
      showFeedback('Không thể gửi đánh giá', error.message);
    }
  };

  const changeAvatar = async () => {
    if (avatarBusy || busy) return;
    setAvatarBusy(true);
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (picked.canceled) return;
      const asset = picked.assets[0];
      const form = new FormData();
      if (Platform.OS === 'web') {
        if (!asset.file) throw new Error('Không đọc được ảnh đã chọn.');
        form.append('file', asset.file);
      } else {
        const image = ImageManipulator.manipulate(asset.uri);
        try {
          const longestSide = Math.max(asset.width, asset.height);
          if (longestSide > 768) {
            image.resize(asset.width >= asset.height ? { width: 768 } : { height: 768 });
          }
          const rendered = await image.renderAsync();
          try {
            const photo = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.84 });
            form.append('file', { uri: photo.uri, name: 'avatar.jpg', type: 'image/jpeg' });
          } finally {
            rendered.release();
          }
        } finally {
          image.release();
        }
      }
      const uploaded = await request('/users/me/avatar', { method: 'PUT', form });
      if (!uploaded?.url) throw new Error('Máy chủ chưa trả ảnh đại diện.');
      const profile = { ...user, avatarUrl: uploaded.url, avatar_url: uploaded.url };
      setUser(profile);
      await AsyncStorage.setItem('vintravel.user', JSON.stringify(profile)).catch(() => {});
      showFeedback('Đã cập nhật', 'Ảnh đại diện đã đồng bộ với tài khoản VinTravel.');
    } catch (error) {
      showFeedback('Không thể đổi ảnh', error.message);
    } finally {
      setAvatarBusy(false);
    }
  };

  const saveProfile = async () => {
    setBusy(true);
    try {
      const profile = await request('/users/me', { method: 'PUT', body: profileForm });
      setUser(profile);
      await AsyncStorage.setItem('vintravel.user', JSON.stringify(profile));
      showFeedback('Đã lưu', 'Thông tin tài khoản đã được cập nhật.');
    } catch (error) {
      showFeedback('Không thể lưu', error.message);
    } finally {
      setBusy(false);
    }
  };

  const createTicket = async () => {
    if (!supportForm.subject.trim() || !supportForm.body.trim()) return;
    setBusy(true);
    try {
      await request('/support/tickets', { method: 'POST', body: {
        subject: supportForm.subject.trim(),
        category: 'general',
        senderEmail: user?.email,
        priority: 'normal',
        body: supportForm.body.trim(),
      } });
      setSupportForm({ subject: '', body: '' });
      const data = await request('/support/tickets/me');
      setTickets(toList(data));
      showFeedback('Đã gửi hỗ trợ', 'VinTravel sẽ phản hồi trong thời gian sớm nhất.');
    } catch (error) {
      showFeedback('Không thể gửi', error.message);
    } finally {
      setBusy(false);
    }
  };

  const sendAssistantMessage = async (messageOverride, visibleOverride) => {
    const requestText = typeof messageOverride === 'string' ? messageOverride.trim() : assistantInput.trim();
    const visibleText = typeof visibleOverride === 'string' ? visibleOverride.trim() : requestText;
    if (!requestText || assistantSending.current) return;
    assistantSending.current = true;
    assistantFollowLatest.current = true;
    setAssistantError('');
    setAssistantMessages((current) => [...current, { role: 'user', text: visibleText, contextText: requestText }]);
    setAssistantInput('');
    setAssistantBusy(true);
    try {
      const history = assistantMessages.filter((message) => !message.failed).slice(-10)
        .map((message) => ({ role: message.role === 'bot' ? 'assistant' : 'user', content: message.contextText || message.text }));
      const reply = await request('/ai/chat', { method: 'POST', body: { message: requestText, history } });
      if (typeof reply?.text !== 'string' || !reply.text.trim()) throw new Error('Missing assistant response');
      setAssistantMessages((current) => [...current, { ...reply, role: 'bot' }]);
    } catch (error) {
      setAssistantMessages((current) => [
        ...current.slice(0, -1), { ...current.at(-1), failed: true },
        { role: 'bot', failed: true, retry: { requestText, visibleText }, text: error.status === 429
          ? 'Bạn gửi tin nhắn hơi nhanh. Vui lòng đợi một lúc rồi thử lại.'
          : 'Chưa kết nối được với trợ lý. Bạn có thể gửi lại câu hỏi.' },
      ]);
    } finally {
      assistantSending.current = false;
      setAssistantBusy(false);
    }
  };

  const openAssistantService = async (id, draft = null) => {
    setAssistantError('');
    try {
      const detail = await request('/services/' + encodeURIComponent(id));
      setSelectedBookingDraft(draft);
      setSelected(detail);
    } catch (error) {
      setAssistantError(error.message || 'Không mở được dịch vụ. Vui lòng thử lại.');
    }
  };

  const openConversation = async (conversation) => {
    const id = conversation.publicId || conversation.public_id || conversation.id;
    try {
      const data = await request('/chat/conversations/' + id + '/messages');
      setMessages(toList(data));
      setSelectedConversation(conversation);
      await request('/chat/conversations/' + id + '/read', { method: 'PUT' });
    } catch (error) {
      showFeedback('Không mở được trò chuyện', error.message);
    }
  };

  const sendMessage = async () => {
    if (!messageText.trim() || !selectedConversation) return;
    const id = selectedConversation.publicId || selectedConversation.public_id || selectedConversation.id;
    try {
      const data = await request('/chat/conversations/' + id + '/messages', { method: 'POST', body: { content: messageText.trim() } });
      const message = data?.message || data;
      setMessages((current) => [...current, message]);
      setMessageText('');
    } catch (error) {
      showFeedback('Không gửi được tin nhắn', error.message);
    }
  };

  const applyStayOffers = async (items, stay) => {
    if (!stay || !items.length) return items;
    const ids = items.map(publicIdOf).filter(Boolean);
    if (!ids.length) return [];
    const query = 'ids=' + encodeURIComponent(ids.join(','))
      + '&from=' + encodeURIComponent(stay.checkIn)
      + '&to=' + encodeURIComponent(stay.checkOut)
      + '&quantity=1&guests=' + encodeURIComponent(stay.guests);
    const data = await request('/services/hotel-offers?' + query);
    const offers = new Map(toList(data).map((offer) => [offer.servicePublicId || offer.service_public_id, offer]));
    return items.flatMap((item) => {
      const offer = offers.get(publicIdOf(item));
      return offer ? [{ ...item, price: offer.averageNightlyPrice ?? offer.average_nightly_price,
        stay: { ...stay, roomId: offer.roomId ?? offer.room_id }, stayTotal: offer.total }] : [];
    });
  };

  const openSearchResult = (item) => {
    setSelectedBookingDraft(item.stay || null);
    setSelected(item);
  };

  const search = async () => {
    setBusy(true);
    setSearchAttempted(true);
    try {
      const params = ['size=50'];
      if (searchType !== 'all') params.push('type=' + encodeURIComponent(searchType));
      const isTransport = ['flight', 'train', 'bus'].includes(searchType);
      if (!isTransport && query.trim()) params.push('q=' + encodeURIComponent(query.trim()));
      const suffix = '?' + params.join('&');
      const data = await request('/services' + suffix);
      let nextResults = await applyStayOffers(toList(data), searchType === 'hotel' ? searchStay : null);
      if (isTransport) {
        const originText = origin.trim().toLocaleLowerCase('vi-VN');
        const destinationText = destination.trim().toLocaleLowerCase('vi-VN');
        nextResults = nextResults.filter((item) => {
          const itemOrigin = String(item?.originCity || item?.origin_city || item?.origin || '').toLocaleLowerCase('vi-VN');
          const itemDestination = String(item?.destinationCity || item?.destination_city || item?.destination || '').toLocaleLowerCase('vi-VN');
          return (!originText || itemOrigin.includes(originText)) && (!destinationText || itemDestination.includes(destinationText));
        });
      }
      const minimum = Math.max(0, Number(minPrice) || 0);
      const maximum = Math.max(minimum, Number(maxPrice) || 10000000);
      nextResults = nextResults.filter((item) => {
        const price = servicePrice(item);
        const rating = Number(item?.rating || item?.averageRating || item?.average_rating || 0);
        return price >= minimum && price <= maximum && (!minRating || rating >= minRating);
      });
      if (userLocation) {
        nextResults = nextResults.map((item) => {
          const coordinates = getCoordinates(item);
          if (!coordinates) return item;
          return {
            ...item,
            distanceKm: distanceKm(userLocation.latitude, userLocation.longitude, coordinates.latitude, coordinates.longitude),
          };
        });
        if (radiusKm > 0) nextResults = nextResults.filter((item) => item.distanceKm != null && item.distanceKm <= radiusKm);
      }
      nextResults.sort((a, b) => {
        if (sortBy === 'price-asc') return servicePrice(a) - servicePrice(b);
        if (sortBy === 'price-desc') return servicePrice(b) - servicePrice(a);
        if (sortBy === 'rating') return Number(b?.rating || 0) - Number(a?.rating || 0);
        if (sortBy === 'distance') return (a?.distanceKm ?? Number.MAX_VALUE) - (b?.distanceKm ?? Number.MAX_VALUE);
        return Number(b?.featured || 0) - Number(a?.featured || 0);
      });
      setResults(nextResults);
    } catch (error) {
      setNotice(error.message);
      setResults([]);
    } finally {
      setBusy(false);
    }
  };

  const openDestination = async (item) => {
    setSearchStay(null);
    setSearchType('all');
    setQuery(item?.name || '');
    setOrigin('');
    setDestination('');
    setTab('search');
    setSearchAttempted(true);
    setBusy(true);
    try {
      const data = await request('/services?size=50&q=' + encodeURIComponent(item?.name || ''));
      setResults(toList(data));
    } catch (error) {
      setNotice(error.message);
      setResults([]);
    } finally {
      setBusy(false);
    }
  };

  const runHomeSearch = async () => {
    const isTransport = ['flight', 'train', 'bus'].includes(homeSearchType);
    if (!isTransport && !homeDestination.trim()) {
      setNotice('Vui lòng nhập thành phố hoặc điểm đến.');
      return;
    }
    if (isTransport && (!homeOrigin.trim() || !homeDestination.trim())) {
      setNotice('Vui lòng nhập đầy đủ điểm đi và điểm đến.');
      return;
    }
    if (homeSearchType === 'hotel' && homeCheckOut <= homeCheckIn) {
      setNotice('Ngày trả phòng phải sau ngày nhận phòng.');
      return;
    }
    setBusy(true);
    setNotice('');
    const intendedStay = homeSearchType === 'hotel'
      ? { checkIn: homeCheckIn, checkOut: homeCheckOut, guests: Number(homeGuests) || 1 }
      : null;
    setSearchStay(intendedStay);
    setSearchType(homeSearchType);
    setQuery(isTransport ? '' : homeDestination.trim());
    setOrigin(isTransport ? homeOrigin.trim() : '');
    setDestination(isTransport ? homeDestination.trim() : '');
    setSearchAttempted(true);
    setTab('search');
    try {
      const params = [`type=${encodeURIComponent(homeSearchType)}`, 'size=50'];
      if (!isTransport) params.push('q=' + encodeURIComponent(homeDestination.trim()));
      const data = await request('/services?' + params.join('&'));
      let items = await applyStayOffers(toList(data), intendedStay);
      if (isTransport) {
        const from = homeOrigin.trim().toLocaleLowerCase('vi-VN');
        const to = homeDestination.trim().toLocaleLowerCase('vi-VN');
        items = items.filter((item) => String(item?.originCity || item?.origin_city || '').toLocaleLowerCase('vi-VN').includes(from)
          && String(item?.destinationCity || item?.destination_city || '').toLocaleLowerCase('vi-VN').includes(to));
      }
      setResults(items);
    } catch (error) {
      setNotice(error.message);
      setResults([]);
    } finally {
      setBusy(false);
    }
  };

  const locateMe = async (fromNearby = false) => {
    setLocating(true);
    setLocationError('');
    try {
      setUserLocation(await requestCurrentCoordinates());
      if (!fromNearby) {
        setSortBy('distance');
        setNotice('Đã lấy vị trí hiện tại. Nhấn tìm để xếp theo khoảng cách gần nhất.');
      }
    } catch (error) {
      if (fromNearby) setLocationError(error.message || 'Không lấy được vị trí. Vui lòng thử lại.');
      else setNotice(error.message || 'Không lấy được vị trí. Vui lòng thử lại.');
    } finally {
      setLocating(false);
    }
  };

  const openBanner = async (banner) => {
    setSearchStay(null);
    const filters = bannerFilters(banner);
    setSearchType(filters.type);
    setQuery(filters.keyword);
    setResults([]);
    setSearchAttempted(true);
    setTab('search');
    setBusy(true);
    try {
      const params = ['size=50'];
      if (filters.type !== 'all') params.push('type=' + encodeURIComponent(filters.type));
      if (filters.keyword) params.push('q=' + encodeURIComponent(filters.keyword));
      const data = await request('/services?' + params.join('&'));
      setResults(toList(data));
    } catch (error) {
      setNotice(error.message);
      setResults([]);
    } finally {
      setBusy(false);
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([loadFeatured(), loadBanners(), loadHomeContent(), token ? loadOrders() : Promise.resolve(), token ? loadUserData() : Promise.resolve()]);
    setRefreshing(false);
  };

  const tabs = useMemo(() => [
    ['home', 'Khám phá', Home],
    ['search', 'Tìm kiếm', Search],
    ['favorites', 'Yêu thích', Heart],
    ['orders', 'Đơn hàng', WalletCards],
    ['account', 'Tài khoản', User],
  ], []);

  const arOverlay = activeAr && (
    <ArDirections destination={activeAr.destination} name={activeAr.name}
      onClose={() => setActiveAr(null)} onOpenMaps={() => openDirections(activeAr.destination)} />
  );

  if (selectedGuide) {
    return <GuideDetailView item={selectedGuide} onBack={() => setSelectedGuide(null)} />;
  }

  if (selected) {
    if (bookingLogin && !token) {
      return <SafeAreaView style={styles.screen}>
        <Pressable accessibilityRole="button" style={styles.subpageBack} onPress={() => setBookingLogin(false)}>
          <ArrowLeft color={COLORS.blue} size={20} /><Text style={styles.subpageBackText}>Quay lại đặt chỗ</Text>
        </Pressable>
        <LoginCard onLogin={login} onAuthComplete={completeAuth} request={request} busy={busy} />
      </SafeAreaView>;
    }
    return <>
      <DetailView item={selected} token={token} request={request} initialDraft={selectedBookingDraft} onOpenAr={openAr}
        onRequireLogin={(draft) => { setSelectedBookingDraft(draft); setBookingLogin(true); }}
        onBack={() => { setSelected(null); setSelectedBookingDraft(null); }}
        onBooked={(order) => { setSelected(null); setSelectedBookingDraft(null); setAccountPage(null); setTab('orders'); setSelectedOrder(order); openOrder(order); loadOrders(); }}
        favorite={isFavorite(selected)} onToggleFavorite={toggleFavorite} />
      {arOverlay}
    </>;
  }

  if (selectedOrder) {
    const status = String(selectedOrder.status || '').toLowerCase();
    const canCancel = ['pending', 'confirmed', 'upcoming'].includes(status);
    const paymentStatus = String(selectedOrder.paymentStatus || selectedOrder.payment_status || '').toLowerCase();
    const canPay = !holdExpired && !['cancelled', 'completed'].includes(status) && ['pending', 'failed', 'partial'].includes(paymentStatus);
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.detailHeader}>
          <Pressable onPress={() => setSelectedOrder(null)} style={styles.backButton}><ArrowLeft color={COLORS.deepBlue} size={22} /></Pressable>
          <Text style={styles.headerTitle}>Chi tiết đặt chỗ</Text>
          <View style={styles.backSpacer} />
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          <LinearGradient colors={[COLORS.deepBlue, COLORS.blue]} style={styles.orderHero}>
            <Receipt color={COLORS.white} size={30} />
            <Text style={styles.orderHeroCode}>{selectedOrder.orderCode || selectedOrder.order_code || publicIdOf(selectedOrder)}</Text>
            <Text style={styles.orderHeroStatus}>{statusLabel(selectedOrder.status)}</Text>
          </LinearGradient>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>{selectedOrder.serviceName || selectedOrder.service_name || 'Dịch vụ VinTravel'}</Text>
            <Text style={styles.detailLine}>Đối tác: {selectedOrder.partnerName || selectedOrder.partner_name || 'VinTravel Partner'}</Text>
            <Text style={styles.detailLine}>Khách hàng: {selectedOrder.userName || selectedOrder.user_name || selectedOrder.guestName || user?.fullName || user?.full_name || ''}</Text>
            <Text style={styles.detailLine}>Email: {selectedOrder.userEmail || selectedOrder.user_email || selectedOrder.guestEmail || user?.email || ''}</Text>
            <Text style={styles.detailLine}>Thời gian: {selectedOrder.checkIn || selectedOrder.check_in || selectedOrder.serviceDate || selectedOrder.service_date || 'Theo lịch dịch vụ'}{(selectedOrder.checkOut || selectedOrder.check_out) ? ' → ' + (selectedOrder.checkOut || selectedOrder.check_out) : ''}</Text>
            {(selectedOrder.cabinClass || selectedOrder.cabin_class) && <Text style={styles.detailLine}>Hạng vé: {CABIN_LABELS[selectedOrder.cabinClass || selectedOrder.cabin_class] || selectedOrder.cabinClass || selectedOrder.cabin_class}</Text>}
            <View style={styles.divider} />
            <View style={styles.totalRow}><Text style={styles.totalLabel}>Tổng thanh toán</Text><Text style={styles.totalValue}>{money(selectedOrder.totalPrice || selectedOrder.total_price)}</Text></View>
            <Text style={styles.paymentStatus}>Thanh toán: {statusLabel(selectedOrder.paymentStatus || selectedOrder.payment_status)}</Text>
            {holdSeconds !== null && <Text style={styles.paymentStatus}>{holdExpired
              ? 'Đã hết thời gian giữ chỗ.'
              : 'Giữ chỗ còn ' + Math.floor(holdSeconds / 60) + ':' + String(holdSeconds % 60).padStart(2, '0')}</Text>}
            {paymentStatus === 'submitted' && <Text style={styles.detailLine}>Đã báo chuyển khoản. Đơn đang chờ đối soát.</Text>}
          </View>
          <OrderPdfActions key={'pdf-' + publicIdOf(selectedOrder)} request={request} orderId={publicIdOf(selectedOrder)}
            orderCode={selectedOrder.orderCode || selectedOrder.order_code} />
          {paymentStatus === 'paid' && ['confirmed', 'upcoming', 'completion_requested', 'completed'].includes(status)
            && <OrderCheckInPass key={publicIdOf(selectedOrder)} request={request} orderId={publicIdOf(selectedOrder)} />}
          {canPay ? (
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Thanh toán đặt chỗ</Text>
              <Text style={styles.infoText}>Chọn phương thức để xem hướng dẫn và số tiền.</Text>
              <View style={styles.paymentChoiceRow}>
                {PAYMENT_METHODS.map(([id, label]) => (
                  <Pressable key={id} disabled={paymentBusy} accessibilityRole="button"
                    accessibilityState={{ selected: paymentQr === id }} onPress={() => choosePaymentMethod(id)}
                    style={[styles.paymentChoice, paymentQr === id && styles.paymentChoiceActive]}>
                    <Text style={styles.paymentChoiceText}>{label}</Text>
                  </Pressable>
                ))}
              </View>
              {paymentBusy ? <ActivityIndicator color={COLORS.blue} style={styles.paymentLoader} /> : null}
              {paymentDemo && <Text style={styles.infoText}>Thanh toán mẫu. Mã chỉ dùng để trình diễn, không chuyển tiền.</Text>}
              {!paymentBusy && paymentImageUrl && !paymentQrFailed && (
                <Image accessibilityLabel={paymentDemo ? 'Mã QR minh họa' : 'QR thanh toán'}
                  source={{ uri: paymentImageUrl }} style={styles.qrImage} resizeMode="contain" onError={() => setPaymentQrFailed(true)} />
              )}
              {!paymentBusy && (paymentBank || paymentDemo) && (
                <View style={styles.paymentDetails}>
                  {paymentBank && <>
                    <Text selectable style={styles.detailLine}>Ngân hàng: {paymentData.bankName || paymentData.bank_name}</Text>
                    <Text selectable style={styles.detailLine}>Số tài khoản: {paymentBank}</Text>
                    <Text selectable style={styles.detailLine}>Chủ tài khoản: {paymentData.bankHolder || paymentData.bank_holder}</Text>
                  </>}
                  <Text selectable style={styles.detailLine}>Nội dung: {paymentData.transferContent || paymentData.transfer_content}</Text>
                  <Text selectable style={styles.detailLine}>Số tiền: {money(paymentData.amount)}</Text>
                </View>
              )}
              {!paymentBusy && (paymentError || paymentQrFailed) && (
                <>
                  <Text accessibilityLiveRegion="polite" style={styles.notice}>{paymentError || (paymentBank
                    ? 'Không tải được ảnh QR. Bạn có thể dùng thông tin chuyển khoản ở trên.' : 'Không tải được ảnh QR.')}</Text>
                  <Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={() => choosePaymentMethod(paymentQr)}>
                    <Text style={styles.secondaryButtonText}>Thử lại</Text>
                  </Pressable>
                </>
              )}
              {!paymentBusy && paymentCheckout && (
                <Pressable style={styles.primaryButton} onPress={() => Linking.openURL(paymentCheckout).catch(() => setPaymentError('Không mở được cổng thanh toán. Vui lòng thử lại.'))}>
                  <Text style={styles.primaryButtonText}>Mở cổng thanh toán</Text>
                </Pressable>
              )}
              {canReportPayment && <Pressable style={styles.primaryButton} onPress={submitPayment}>
                <Text style={styles.primaryButtonText}>{paymentDemo ? 'Báo thanh toán mẫu' : 'Tôi đã thanh toán'}</Text>
              </Pressable>}
            </View>
          ) : null}
          {status === 'completed' ? (
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Đánh giá trải nghiệm</Text>
              <View style={styles.ratingRow}>{['1', '2', '3', '4', '5'].map((rating) => <Pressable key={rating} onPress={() => setReviewForm((current) => ({ ...current, rating }))}><Star color={Number(rating) <= Number(reviewForm.rating) ? '#FBBF24' : '#D1D5DB'} size={28} /></Pressable>)}</View>
              <TextInput style={[styles.input, styles.multilineInput]} multiline value={reviewForm.comment} onChangeText={(comment) => setReviewForm((current) => ({ ...current, comment }))} placeholder="Chia sẻ cảm nhận của bạn" />
              <Pressable style={styles.primaryButton} onPress={submitReview}><Text style={styles.primaryButtonText}>Gửi đánh giá</Text></Pressable>
            </View>
          ) : null}
          {canCancel ? <Pressable style={styles.dangerButton} onPress={cancelOrder}><CloseCircle color={COLORS.red} size={19} /><Text style={styles.dangerButtonText}>Hủy đặt chỗ</Text></Pressable> : null}
        </ScrollView>
      </SafeAreaView>
    );
  }

  const renderHome = () => {
    const activeBanner = banners[currentBanner];
    const activeBannerImage = serviceImage(activeBanner);
    const serviceRail = (eyebrow, title, items, type) => items.length ? (
      <View style={styles.homeSection}>
        <View style={styles.sectionHeader}>
          <View><Text style={styles.eyebrow}>{eyebrow}</Text><Text style={styles.sectionTitle}>{title}</Text></View>
          <Pressable onPress={() => { setSearchType(type); setQuery(''); setResults(items); setSearchAttempted(true); setTab('search'); }} style={styles.seeAll}><Text style={styles.seeAllText}>Xem tất cả</Text><ChevronRight color={COLORS.blue} size={16} /></Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalRail}>
          {items.slice(0, 8).map((item) => <View style={styles.railCard} key={String(serviceId(item))}><ServiceCard item={item} onPress={setSelected} favorite={isFavorite(item)} onToggleFavorite={toggleFavorite} /></View>)}
        </ScrollView>
      </View>
    ) : null;

    return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      {activeBanner ? (
        <View style={styles.promoHero}>
          {activeBannerImage && !bannerImageFailed ? (
            <Image source={{ uri: activeBannerImage }} style={styles.promoHeroImage} resizeMode="cover" onError={() => setBannerImageFailed(true)} />
          ) : (
            <LinearGradient colors={[COLORS.deepBlue, COLORS.blue, '#139DDE']} style={styles.promoHeroImage} />
          )}
          <LinearGradient colors={['rgba(5,16,37,0.20)', 'rgba(5,16,37,0.90)']} style={styles.promoHeroOverlay} />
          <View style={styles.promoCounter}>
            <Text style={styles.promoCounterActive}>{String(currentBanner + 1).padStart(2, '0')}</Text>
            <Text style={styles.promoCounterText}> / {String(banners.length).padStart(2, '0')}</Text>
          </View>
          <View style={styles.promoHeroContent}>
            <View style={styles.promoBadge}><View style={styles.promoDot} /><Sparkles color={COLORS.orange} size={14} /><Text style={styles.promoBadgeText}>Ưu đãi đặc biệt</Text></View>
            <Text style={styles.promoTitle} numberOfLines={2}>{activeBanner.title || 'Ưu đãi VinTravel'}</Text>
            <Text style={styles.promoSubtitle} numberOfLines={2}>{activeBanner.subtitle || 'Khám phá ưu đãi hấp dẫn dành cho chuyến đi của bạn.'}</Text>
            <Pressable style={styles.promoButton} onPress={() => openBanner(activeBanner)} accessibilityLabel={`Khám phá ${activeBanner.title || 'ưu đãi'}`}>
              <Text style={styles.promoButtonText}>Khám phá ngay</Text>
              <ChevronRight color={COLORS.white} size={18} />
            </Pressable>
          </View>
          {banners.length > 1 ? (
            <>
              <Pressable style={[styles.promoArrow, styles.promoArrowLeft]} onPress={() => setCurrentBanner((current) => (current - 1 + banners.length) % banners.length)} accessibilityLabel="Banner trước">
                <ArrowLeft color={COLORS.white} size={18} />
              </Pressable>
              <Pressable style={[styles.promoArrow, styles.promoArrowRight]} onPress={() => setCurrentBanner((current) => (current + 1) % banners.length)} accessibilityLabel="Banner tiếp theo">
                <ChevronRight color={COLORS.white} size={20} />
              </Pressable>
              <View style={styles.promoDots}>{banners.map((banner, index) => <Pressable key={String(publicIdOf(banner) || index)} onPress={() => setCurrentBanner(index)} style={[styles.promoDotNav, index === currentBanner && styles.promoDotNavActive]} accessibilityLabel={`Mở banner ${index + 1}`} />)}</View>
            </>
          ) : null}
        </View>
      ) : (
        <LinearGradient colors={[COLORS.deepBlue, COLORS.blue, '#139DDE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <View style={styles.heroGlow} />
          <View style={styles.heroBadge}><Sparkles color="#FFD166" size={14} /><Text style={styles.heroBadgeText}>ỨNG DỤNG DU LỊCH THÔNG MINH</Text></View>
          <Text style={styles.heroTitle}>Khám phá thế giới cùng <Text style={styles.heroTitleAccent}>VinTravel</Text></Text>
          <Text style={styles.heroText}>Đặt khách sạn, tour và vé di chuyển trong vài chạm.</Text>
          <Pressable style={styles.heroButton} onPress={() => setTab('search')}>
            <Search color={COLORS.deepBlue} size={19} />
            <Text style={styles.heroButtonText}>Tìm chuyến đi</Text>
            <ChevronRight color={COLORS.deepBlue} size={18} />
          </Pressable>
        </LinearGradient>
      )}
      <View style={styles.homeSearchCard}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.homeSearchTabs}>
          {HOME_SEARCH_TYPES.map(([value, label, Icon]) => (
            <Pressable key={value} onPress={() => { setHomeSearchType(value); setHomeDestination(''); setHomeOrigin(''); }} style={[styles.homeSearchTab, homeSearchType === value && styles.homeSearchTabActive]}>
              <Icon color={homeSearchType === value ? COLORS.white : COLORS.deepBlue} size={18} />
              <Text style={[styles.homeSearchTabText, homeSearchType === value && styles.homeSearchTabTextActive]}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {['flight', 'train', 'bus'].includes(homeSearchType) ? (
          <View style={styles.homeRouteFields}>
            <View style={styles.homeSearchField}><MapPin color={COLORS.blue} size={18} /><View style={styles.homeSearchFieldCopy}><Text style={styles.homeFieldLabel}>ĐIỂM ĐI</Text><TextInput value={homeOrigin} onChangeText={setHomeOrigin} placeholder="Chọn nơi khởi hành" placeholderTextColor="#9CA3AF" style={styles.homeFieldInput} /></View></View>
            <View style={styles.homeRouteJoin}><View style={styles.homeRouteJoinLine} /><Ionicons name="swap-vertical" color={COLORS.blue} size={18} /></View>
            <View style={styles.homeSearchField}><MapPin color={COLORS.orange} size={18} /><View style={styles.homeSearchFieldCopy}><Text style={styles.homeFieldLabel}>ĐIỂM ĐẾN</Text><TextInput value={homeDestination} onChangeText={setHomeDestination} placeholder="Chọn nơi đến" placeholderTextColor="#9CA3AF" style={styles.homeFieldInput} /></View></View>
          </View>
        ) : (
          <View style={styles.homeSearchField}><MapPin color={COLORS.blue} size={19} /><View style={styles.homeSearchFieldCopy}><Text style={styles.homeFieldLabel}>ĐIỂM ĐẾN</Text><TextInput value={homeDestination} onChangeText={setHomeDestination} placeholder="Chọn thành phố / điểm đến" placeholderTextColor="#9CA3AF" style={styles.homeFieldInput} /></View></View>
        )}
        {homeSearchType === 'hotel' ? (
          <View style={styles.homeDateGrid}>
            <View style={styles.homeDateField}><CalendarDays color={COLORS.blue} size={18} /><View style={styles.homeSearchFieldCopy}><Text style={styles.homeFieldLabel}>NHẬN PHÒNG</Text><TextInput value={homeCheckIn} onChangeText={setHomeCheckIn} placeholder="YYYY-MM-DD" style={styles.homeDateInput} /></View></View>
            <View style={styles.homeDateField}><CalendarDays color={COLORS.orange} size={18} /><View style={styles.homeSearchFieldCopy}><Text style={styles.homeFieldLabel}>TRẢ PHÒNG</Text><TextInput value={homeCheckOut} onChangeText={setHomeCheckOut} placeholder="YYYY-MM-DD" style={styles.homeDateInput} /></View></View>
            <View style={[styles.homeDateField, styles.homeGuestField]}><User color={COLORS.blue} size={18} /><View style={styles.homeSearchFieldCopy}><Text style={styles.homeFieldLabel}>KHÁCH & PHÒNG</Text><View style={styles.homeGuestChoices}>{['1','2','3','4'].map((value) => <Pressable key={value} onPress={() => setHomeGuests(value)} style={[styles.homeGuestChoice, homeGuests === value && styles.homeGuestChoiceActive]}><Text style={[styles.homeGuestChoiceText, homeGuests === value && styles.homeGuestChoiceTextActive]}>{value}</Text></Pressable>)}</View></View></View>
          </View>
        ) : null}
        <Pressable style={styles.homeSearchSubmit} onPress={runHomeSearch}><Search color={COLORS.white} size={20} /><Text style={styles.homeSearchSubmitText}>Tìm kiếm</Text></Pressable>
      </View>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <Pressable accessibilityRole="button" style={styles.nearbyEntrance} onPress={() => { setAccountPage(null); setTab('nearby'); }}>
        <View style={styles.listIcon}><Compass color={COLORS.blue} size={22} /></View>
        <View style={styles.listCopy}>
          <Text style={styles.listTitle}>Khám phá gần đây</Text>
          <Text style={styles.listText}>{supportsArDirections ? 'Tìm dịch vụ quanh bạn và chỉ hướng AR.' : 'Tìm dịch vụ quanh bạn và mở chỉ đường trên bản đồ.'}</Text>
        </View>
        <ChevronRight color={COLORS.blue} size={20} />
      </Pressable>
      {supportsArDirections && savedAr && (
        <Pressable accessibilityRole="button" style={styles.nearbyEntrance}
          onPress={() => setActiveAr(savedAr)}>
          <View style={styles.listIcon}><Compass color={COLORS.blue} size={22} /></View>
          <View style={styles.listCopy}>
            <Text style={styles.listTitle}>Mở lại điểm đến AR</Text>
            <Text style={styles.listText}>{savedAr.name} · Đã lưu trên thiết bị</Text>
          </View>
          <ChevronRight color={COLORS.blue} size={20} />
        </Pressable>
      )}
      <View style={styles.quickMenu}>
        {[
          ['Khách sạn', BedDouble, 'hotel'],
          ['Tour', Compass, 'tour'],
          ['Hoạt động', Ticket, 'activity'],
          ['Di chuyển', Plane, 'flight'],
        ].map(([label, Icon, value]) => (
          <Pressable key={label} style={styles.quickItem} onPress={() => { setSearchStay(null); setSearchType(value); setQuery(''); setResults([]); setSearchAttempted(false); setTab('search'); }}>
            <LinearGradient colors={[COLORS.paleBlue, COLORS.white]} style={styles.quickIcon}><Icon color={COLORS.blue} size={22} /></LinearGradient>
            <Text style={styles.quickText}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {vouchers.length ? (
        <LinearGradient colors={['#0B2A69', COLORS.deepBlue, '#135BBD']} style={styles.voucherSection}>
          <View style={styles.voucherHeading}><View><Text style={styles.voucherEyebrow}>ƯU ĐÃI HOT</Text><Text style={styles.voucherTitle}>Mã giảm giá dành cho bạn</Text></View><Pricetag color="#FFD166" size={28} /></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.voucherRail}>
            {vouchers.map((voucher) => {
              const id = publicIdOf(voucher);
              return <Pressable key={String(id)} accessibilityRole="button" accessibilityLabel={`Điều kiện mã ${voucher.code}`}
                accessibilityState={{ expanded: selectedVoucherId === id }} style={styles.voucherCard}
                onPress={() => setSelectedVoucherId((current) => current === id ? null : id)}>
                <View style={styles.voucherDiscount}><Text style={styles.voucherDiscountValue}>{voucher.discountType === 'percentage'
                  ? `${voucher.discountValue}%` : money(voucher.discountValue)}</Text><Text style={styles.voucherDiscountLabel}>GIẢM</Text></View>
                <View style={styles.voucherCopy}>
                  <Text style={styles.voucherCardTitle} numberOfLines={1}>{voucher.title}</Text>
                  <Text style={styles.voucherDescription} numberOfLines={1}>{voucher.description}</Text>
                  <View style={styles.voucherCodeRow}><Text style={styles.voucherCode}>{voucher.code}</Text><Text style={styles.voucherTap}>Xem điều kiện</Text></View>
                </View>
              </Pressable>;
            })}
          </ScrollView>
          {vouchers.filter((voucher) => publicIdOf(voucher) === selectedVoucherId).map((voucher) => (
            <View key={String(selectedVoucherId)} style={styles.voucherDetails} accessibilityLiveRegion="polite">
              <Text selectable style={styles.voucherCode}>{voucher.code}</Text>
              {!!voucher.description && <Text style={styles.voucherCondition}>{voucher.description}</Text>}
              {voucher.minOrderValue > 0 && <Text style={styles.voucherCondition}>Đơn tối thiểu {money(voucher.minOrderValue)}</Text>}
              {voucher.maxDiscount > 0 && <Text style={styles.voucherCondition}>Giảm tối đa {money(voucher.maxDiscount)}</Text>}
              {!!voucher.validTo && <Text style={styles.voucherCondition}>Hạn sử dụng {new Date(voucher.validTo + 'T00:00:00').toLocaleDateString('vi-VN')}</Text>}
            </View>
          ))}
        </LinearGradient>
      ) : null}
      {destinations.length ? (
        <View style={styles.homeSection}>
          <View style={styles.sectionHeader}>
            <View><Text style={styles.eyebrow}>ĐIỂM ĐẾN</Text><Text style={styles.sectionTitle}>Điểm đến phổ biến</Text></View>
            <Pressable onPress={() => { setSearchType('all'); setQuery(''); setResults(featured); setSearchAttempted(true); setTab('search'); }} style={styles.seeAll}><Text style={styles.seeAllText}>Khám phá</Text><ChevronRight color={COLORS.blue} size={16} /></Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalRail}>
            {destinations.map((item) => <DestinationCard key={String(publicIdOf(item))} item={item} onPress={openDestination} />)}
          </ScrollView>
        </View>
      ) : null}
      <View style={styles.sectionHeader}>
        <View><Text style={styles.eyebrow}>ƯU ĐÃI HOT</Text><Text style={styles.sectionTitle}>Dịch vụ nổi bật</Text></View>
        <Pressable onPress={() => setTab('search')} style={styles.seeAll}><Text style={styles.seeAllText}>Xem tất cả</Text><ChevronRight color={COLORS.blue} size={16} /></Pressable>
      </View>
      {loading ? <ActivityIndicator color={COLORS.blue} size="large" /> : featured.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalRail}>{featured.slice(0, 8).map(item => <View style={styles.railCard} key={String(serviceId(item))}><ServiceCard item={item} onPress={setSelected} favorite={isFavorite(item)} onToggleFavorite={toggleFavorite} /></View>)}</ScrollView> : <EmptyState title="Chưa có dịch vụ" description="Kéo xuống để tải lại hoặc kiểm tra backend." />}
      {serviceRail('KHÁM PHÁ', 'Tour du lịch nổi bật', homeTours, 'tour')}
      {serviceRail('LƯU TRÚ', 'Khách sạn nổi bật', homeHotels, 'hotel')}
      {serviceRail('VUI CHƠI & TRẢI NGHIỆM', 'Hoạt động du lịch', homeActivities, 'activity')}
      {serviceRail('DI CHUYỂN', 'Vé máy bay nổi bật', homeTransport, 'flight')}
      {guides.length ? (
        <View style={styles.homeSection}>
          <View style={styles.sectionHeader}>
            <View><Text style={styles.eyebrow}>CẨM NANG DU LỊCH</Text><Text style={styles.sectionTitle}>Kinh nghiệm hay</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Xem tất cả cẩm nang"
              style={styles.seeAll} onPress={() => { setTab('guides'); if (guideLibrary.page < 0) loadGuideLibrary(); }}>
              <Text style={styles.seeAllText}>Xem tất cả</Text><ChevronRight color={COLORS.blue} size={16} />
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalRail}>
            {guides.map((item) => <GuideCard key={String(publicIdOf(item) || item?.slug)} item={item} onPress={setSelectedGuide} />)}
          </ScrollView>
        </View>
      ) : null}
      <LinearGradient colors={[COLORS.deepBlue, COLORS.blue]} style={styles.mobileValueBanner}>
        <ShieldCheck color={COLORS.white} size={28} />
        <View style={styles.mobileValueCopy}><Text style={styles.mobileValueTitle}>An tâm đặt chuyến cùng VinTravel</Text><Text style={styles.mobileValueText}>Thanh toán bảo mật • Hỗ trợ 24/7 • Đối tác đã xác minh</Text></View>
      </LinearGradient>
    </ScrollView>
    );
  };

  const renderGuideLibrary = () => (
    <ScrollView contentContainerStyle={styles.content}>
      <Pressable accessibilityRole="button" style={styles.subpageBack} onPress={() => setTab('home')}>
        <ArrowLeft color={COLORS.blue} size={20} /><Text style={styles.subpageBackText}>Trang chủ</Text>
      </Pressable>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Cẩm nang du lịch</Text>
      {guideLibrary.items.map(item => (
        <GuideCard key={String(publicIdOf(item) || item.slug)} item={item} fullWidth onPress={setSelectedGuide} />
      ))}
      {guideLibraryLoading ? <ActivityIndicator color={COLORS.blue} /> : null}
      {guideLibraryError ? <EmptyState title={guideLibraryError} action="Thử lại"
        onAction={() => loadGuideLibrary(guideLibrary.page + 1)} /> : null}
      {!guideLibraryLoading && !guideLibraryError && guideLibrary.page >= 0 && !guideLibrary.items.length
        ? <EmptyState title="Chưa có bài viết" /> : null}
      {!guideLibraryLoading && !guideLibraryError && guideLibrary.page + 1 < guideLibrary.pages ? (
        <Pressable accessibilityRole="button" style={styles.secondaryButton}
          onPress={() => loadGuideLibrary(guideLibrary.page + 1)}>
          <Text style={styles.secondaryButtonText}>Xem thêm bài viết</Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );

  const renderSearch = () => {
    const isTransport = ['flight', 'train', 'bus'].includes(searchType);
    return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <LinearGradient colors={[COLORS.deepBlue, COLORS.blue]} style={styles.pageBanner}>
        <View style={styles.pageIcon}><Search color={COLORS.white} size={24} /></View>
        <Text style={styles.pageTitleLight}>Tìm chuyến đi</Text>
        <Text style={styles.pageSubtitleLight}>Khách sạn, tour, địa điểm và trải nghiệm phù hợp với bạn.</Text>
      </LinearGradient>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeFilterScroll} contentContainerStyle={styles.typeFilterContent}>
        {MOBILE_SEARCH_TYPES.map(([value, label, Icon]) => (
          <Pressable key={value} onPress={() => { setSearchType(value); setResults([]); setSearchAttempted(false); }} style={[styles.typeFilterChip, searchType === value && styles.typeFilterChipActive]}>
            <Icon color={searchType === value ? COLORS.white : COLORS.deepBlue} size={15} />
            <Text style={[styles.typeFilterText, searchType === value && styles.typeFilterTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {isTransport ? (
        <View style={styles.transportSearchBox}>
          <View style={styles.searchInputWrap}><MapPin color={COLORS.blue} size={19} /><TextInput value={origin} onChangeText={setOrigin} placeholder="Điểm đi" placeholderTextColor="#9CA3AF" style={styles.searchInput} /></View>
          <View style={styles.routeConnector}><View style={styles.routeLine} /><Ionicons name="swap-vertical" color={COLORS.blue} size={20} /></View>
          <View style={styles.searchInputWrap}><MapPin color={COLORS.orange} size={19} /><TextInput value={destination} onChangeText={setDestination} onSubmitEditing={search} placeholder="Điểm đến" placeholderTextColor="#9CA3AF" style={styles.searchInput} /></View>
          <Pressable style={styles.fullSearchButton} onPress={search}><Search color={COLORS.white} size={20} /><Text style={styles.fullSearchButtonText}>Tìm chuyến</Text></Pressable>
        </View>
      ) : (
        <View style={styles.searchRow}>
          <View style={styles.searchInputWrap}><MapPin color={COLORS.muted} size={19} /><TextInput value={query} onChangeText={setQuery} onSubmitEditing={search} placeholder="Bạn muốn đi đâu?" placeholderTextColor="#9CA3AF" style={styles.searchInput} /></View>
          <Pressable style={styles.searchButton} onPress={search}><Search color={COLORS.white} size={21} /></Pressable>
        </View>
      )}
      <View style={styles.searchToolsRow}>
        <Pressable style={[styles.locationButton, userLocation && styles.locationButtonActive]} onPress={() => locateMe()} disabled={locating}>
          {locating ? <ActivityIndicator color={userLocation ? COLORS.white : COLORS.blue} /> : <MapPin color={userLocation ? COLORS.white : COLORS.blue} size={17} />}
          <Text style={[styles.locationButtonText, userLocation && styles.locationButtonTextActive]}>{userLocation ? 'Vị trí của bạn' : 'Vị trí hiện tại'}</Text>
        </Pressable>
        <Pressable style={[styles.filterButton, filterOpen && styles.filterButtonActive]} onPress={() => setFilterOpen((value) => !value)}><Options color={filterOpen ? COLORS.white : COLORS.deepBlue} size={18} /><Text style={[styles.filterButtonText, filterOpen && styles.filterButtonTextActive]}>Bộ lọc</Text></Pressable>
      </View>
      {filterOpen ? (
        <View style={styles.filterPanel}>
          <View style={styles.filterHeadingRow}><View><Text style={styles.filterTitle}>Bộ lọc tìm kiếm</Text><Text style={styles.filterHint}>Giống bộ lọc trên website</Text></View><Pressable onPress={() => { setMinPrice('0'); setMaxPrice('10000000'); setMinRating(0); setSortBy('popular'); setRadiusKm(50); }}><Text style={styles.resetText}>Đặt lại</Text></Pressable></View>
          <Text style={styles.label}>Khoảng giá</Text>
          <View style={styles.priceFilterRow}><TextInput value={minPrice} onChangeText={setMinPrice} keyboardType="number-pad" style={[styles.input, styles.priceInput]} placeholder="Từ" /><Text style={styles.priceDash}>—</Text><TextInput value={maxPrice} onChangeText={setMaxPrice} keyboardType="number-pad" style={[styles.input, styles.priceInput]} placeholder="Đến" /></View>
          <Text style={styles.label}>Đánh giá tối thiểu</Text>
          <View style={styles.filterChipRow}>{[0, 3, 4, 5].map((rating) => <Pressable key={rating} onPress={() => setMinRating(rating)} style={[styles.smallFilterChip, minRating === rating && styles.smallFilterChipActive]}><Text style={[styles.smallFilterText, minRating === rating && styles.smallFilterTextActive]}>{rating ? `${rating}★+` : 'Tất cả'}</Text></Pressable>)}</View>
          <Text style={styles.label}>Sắp xếp</Text>
          <View style={styles.filterChipRow}>{[['popular', 'Phổ biến'], ['price-asc', 'Giá thấp'], ['price-desc', 'Giá cao'], ['rating', 'Đánh giá'], ['distance', 'Gần nhất']].map(([value, label]) => <Pressable key={value} onPress={() => setSortBy(value)} style={[styles.smallFilterChip, sortBy === value && styles.smallFilterChipActive]}><Text style={[styles.smallFilterText, sortBy === value && styles.smallFilterTextActive]}>{label}</Text></Pressable>)}</View>
          {userLocation ? <><Text style={styles.label}>Bán kính: {radiusKm} km</Text><View style={styles.filterChipRow}>{[5, 10, 25, 50, 100].map((value) => <Pressable key={value} onPress={() => setRadiusKm(value)} style={[styles.smallFilterChip, radiusKm === value && styles.smallFilterChipActive]}><Text style={[styles.smallFilterText, radiusKm === value && styles.smallFilterTextActive]}>{value} km</Text></Pressable>)}</View></> : null}
          <Pressable style={styles.applyFilterButton} onPress={search}><Pricetag color={COLORS.white} size={18} /><Text style={styles.fullSearchButtonText}>Áp dụng bộ lọc</Text></Pressable>
        </View>
      ) : null}
      {searchType === 'hotel' && searchStay && <Text style={styles.resultCount}>{searchStay.checkIn} → {searchStay.checkOut} · {searchStay.guests} khách</Text>}
      {notice && <Text style={styles.notice}>{notice}</Text>}
      {searchAttempted && !busy ? <Text style={styles.resultCount}>{results.length} kết quả phù hợp</Text> : null}
      {busy ? <ActivityIndicator color={COLORS.blue} /> : results.length ? results.map(item => <View key={String(serviceId(item))}>{item.distanceKm != null ? <Text style={styles.distanceLabel}>Cách bạn {item.distanceKm.toFixed(1)} km</Text> : null}{item.stay && <Text style={styles.distanceLabel}>Tổng kỳ ở từ {money(item.stayTotal)}</Text>}<ServiceCard item={item} onPress={openSearchResult} favorite={isFavorite(item)} onToggleFavorite={toggleFavorite} /></View>) : <EmptyState title={searchAttempted ? 'Không tìm thấy dịch vụ phù hợp' : 'Tìm chuyến đi phù hợp'} description={searchAttempted ? 'Thử đổi ngày, địa điểm hoặc bộ lọc.' : 'Chọn loại dịch vụ và nhập địa điểm hoặc tên dịch vụ để bắt đầu.'} action="Về Khám phá" onAction={() => setTab('home')} />}
    </ScrollView>
    );
  };

  const renderFavorites = () => {
    if (!token) return <LoginCard onLogin={login} onAuthComplete={completeAuth} request={request} busy={busy} />;
    return (
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <View style={styles.pageHeadingRow}><View style={styles.pageHeadingIcon}><HeartFilled color={COLORS.red} size={23} /></View><View style={styles.pageHeadingCopy}><Text style={styles.pageTitle}>Dịch vụ yêu thích</Text><Text style={styles.pageSubtitle}>Lưu lại để đặt chỗ nhanh hơn.</Text></View></View>
        {favorites.length ? favorites.map((item) => <ServiceCard key={String(serviceId(item))} item={item} onPress={setSelected} favorite onToggleFavorite={toggleFavorite} />) : <EmptyState title="Chưa có mục yêu thích" description="Bấm biểu tượng trái tim tại dịch vụ bạn quan tâm." action="Khám phá ngay" onAction={() => setTab('home')} />}
      </ScrollView>
    );
  };

  const renderOrders = () => {
    if (!token) return <LoginCard onLogin={login} onAuthComplete={completeAuth} request={request} busy={busy} />;
    return (
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
        <View style={styles.pageHeadingRow}><View style={styles.pageHeadingIcon}><CalendarDays color={COLORS.blue} size={23} /></View><View style={styles.pageHeadingCopy}><Text style={styles.pageTitle}>Đặt chỗ của tôi</Text><Text style={styles.pageSubtitle}>Theo dõi xác nhận, thanh toán và trạng thái.</Text></View></View>
        {orders.length ? orders.map(order => (
          <Pressable style={styles.orderCard} key={String(order.publicId || order.id)} onPress={() => openOrder(order)}>
            <View style={styles.orderTop}>
            <Text style={styles.orderCode}>{order.code || order.orderCode || order.order_code || String(order.publicId || order.public_id || order.id).slice(0, 8)}</Text>
              <View style={[styles.statusChip, { backgroundColor: String(order.status || '').toLowerCase() === 'completed' ? '#EAF8F1' : '#FFF0E8' }]}>
                <Text style={styles.statusText}>{statusLabel(order.status || order.paymentStatus || order.payment_status)}</Text>
              </View>
            </View>
            <Text style={styles.orderTitle}>{order.serviceName || order.service_name || order.service?.name || 'Dịch vụ VinTravel'}</Text>
            <Text style={styles.cardMeta}>{order.checkIn || order.check_in || order.serviceDate || order.service_date || ''} {(order.checkOut || order.check_out) ? '→ ' + (order.checkOut || order.check_out) : ''}</Text>
            <View style={styles.orderBottom}><Text style={styles.price}>{money(order.totalPrice || order.total_price || order.totalAmount || order.total_amount || order.amount)}</Text><View style={styles.inlineLink}><Text style={styles.inlineLinkText}>Xem chi tiết</Text><ChevronRight color={COLORS.blue} size={16} /></View></View>
          </Pressable>
        )) : <EmptyState title="Chưa có đơn đặt chỗ" description="Dịch vụ bạn đặt sẽ xuất hiện tại đây." action="Khám phá dịch vụ" onAction={() => setTab('home')} />}
      </ScrollView>
    );
  };

  const renderAccount = () => {
    if (!token && accountPage !== 'assistant') return <LoginCard onLogin={login} onAuthComplete={completeAuth} request={request} busy={busy} />;
    if (accountPage === 'trips') {
      return <TripPlanner request={request} orders={orders} initialId={tripInitialId} onOpenOrder={openOrder}
        openDirections={openDirections} onBack={() => { setTripInitialId(''); setAccountPage(null); }} />;
    }
    if (accountPage === 'assistant') {
      const suggestions = ['Lịch trình Phú Quốc 3 ngày', 'Khách sạn Nha Trang dưới 3 triệu', 'Tour Đà Nẵng cho gia đình'];
      return (
        <KeyboardAvoidingView style={styles.assistantScreen} enabled={Platform.OS === 'ios'} behavior="padding">
          <View style={styles.assistantHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng trợ lý AI" style={[styles.backButton, styles.assistantBack]} onPress={() => {
              setAccountPage(null);
              setTab(assistantReturnTab.current);
            }}><ArrowLeft color={COLORS.white} size={20} /></Pressable>
            <View style={styles.listCopy}><Text style={styles.assistantHeaderTitle}>VinTravel Smart Assistant</Text><Text style={styles.assistantHeaderText}>Gợi ý từ dữ liệu dịch vụ thực tế</Text></View>
            <Sparkles color="#FFD166" size={23} />
          </View>
          <ScrollView ref={assistantScroll} style={styles.assistantHistory} contentContainerStyle={styles.assistantMessages}
            keyboardShouldPersistTaps="handled" scrollEventThrottle={100}
            onScroll={({ nativeEvent }) => {
              assistantFollowLatest.current = nativeEvent.contentSize.height
                - nativeEvent.layoutMeasurement.height - nativeEvent.contentOffset.y < 80;
            }}
            onContentSizeChange={() => {
              if (assistantFollowLatest.current) assistantScroll.current?.scrollToEnd({ animated: false });
            }}>
            {assistantMessages.map((message, index) => (
              <View key={`${message.role}-${index}`} style={[styles.assistantBubble, message.role === 'user' ? styles.assistantBubbleUser : styles.assistantBubbleBot]}>
                <Text style={[styles.assistantBubbleText, message.role === 'user' && styles.assistantBubbleTextUser]}>{message.text}</Text>
                {message.retry && index === assistantMessages.length - 1 && (
                  <Pressable accessibilityRole="button" onPress={() => sendAssistantMessage(message.retry.requestText, message.retry.visibleText)} style={styles.assistantAction}>
                    <Text style={styles.assistantActionText}>Gửi lại</Text>
                  </Pressable>
                )}
                {message.itinerary?.map((line) => <Text key={line} style={styles.assistantPlanLine}>• {line}</Text>)}
                {message.itinerary?.length > 0 && token && (
                  <Pressable accessibilityRole="button" style={styles.assistantAction} disabled={tripSaving}
                    onPress={async () => {
                      setTripSaving(true);
                      try {
                        const trip = await request('/trips', { method: 'POST', body: {
                          title: 'Lịch trình du lịch gợi ý',
                          suggestions: message.itinerary.filter((line) => typeof line === 'string' && line.trim()).slice(0, 21).map((line) => line.trim().slice(0, 650)),
                          service_ids: (message.recommendations || []).map(publicIdOf).filter((id) => typeof id === 'string' && id.length <= 36).slice(0, 10),
                        } });
                        setTripInitialId(publicIdOf(trip));
                        setAccountPage('trips');
                      } catch (error) {
                        setAssistantError(error.message || 'Không lưu được lịch trình. Vui lòng thử lại.');
                      } finally {
                        setTripSaving(false);
                      }
                    }}>
                    <Text style={styles.assistantActionText}>{tripSaving ? 'Đang lưu…' : 'Lưu vào lịch trình'}</Text>
                  </Pressable>
                )}
                {message.recommendations?.filter(publicIdOf).map((item) => (
                  <View key={String(publicIdOf(item))} style={styles.assistantRecommendation}>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Xem chi tiết ${item?.name || 'dịch vụ'}`}
                      style={styles.assistantRecommendationMain} onPress={() => openAssistantService(publicIdOf(item))}>
                      <AssistantServiceImage uri={serviceImage(item)} />
                      <View style={styles.listCopy}><Text style={styles.assistantRecommendationName} numberOfLines={2}>{item?.name || 'Dịch vụ VinTravel'}</Text><Text style={styles.assistantRecommendationMeta}>{item?.location || 'Việt Nam'} · {money(item?.price || item?.salePrice || item?.sale_price)}</Text><Text style={styles.assistantViewDetail}>Xem chi tiết</Text></View>
                      <ChevronRight color={COLORS.blue} size={18} />
                    </Pressable>
                    <Pressable disabled={assistantBusy} accessibilityRole="button" accessibilityLabel={`${String(item?.type || '').toLowerCase() === 'hotel' ? 'Chọn khách sạn' : 'Chọn dịch vụ'} ${item?.name || ''}`} style={[styles.assistantChooseButton, assistantBusy && styles.buttonDisabled]} onPress={() => sendAssistantMessage(`[CHỌN_DỊCH_VỤ:${publicIdOf(item)}] Tôi chọn ${item?.name || 'dịch vụ này'}`, `Tôi chọn ${item?.name || 'dịch vụ này'}`)}>
                      <Text style={styles.assistantChooseText}>{String(item?.type || '').toLowerCase() === 'hotel' ? 'Chọn khách sạn này' : 'Chọn dịch vụ này'}</Text>
                    </Pressable>
                  </View>
                ))}
                {message.action === 'orders' && <Pressable style={styles.assistantAction} onPress={() => { setAccountPage(null); setTab('orders'); }}><Text style={styles.assistantActionText}>Mở đơn đặt chỗ</Text></Pressable>}
                {message.action === 'support' && <Pressable style={styles.assistantAction} onPress={() => setAccountPage('support')}><Text style={styles.assistantActionText}>Mở trung tâm hỗ trợ</Text></Pressable>}
                {message.bookingDraft?.servicePublicId && (
                  <View style={styles.assistantDraft}>
                    <Text style={styles.assistantDraftTitle}>AI đã chuẩn bị đặt chỗ</Text>
                    <Text style={styles.assistantDraftText}>{message.bookingDraft.serviceName} · {message.bookingDraft.guests || 1} khách</Text>
                    <Text style={styles.assistantDraftText}>{message.bookingDraft.checkIn && message.bookingDraft.checkOut
                      ? `${message.bookingDraft.checkIn} → ${message.bookingDraft.checkOut}`
                      : message.bookingDraft.serviceDate || 'Chọn ngày ở bước tiếp theo'}</Text>
                    <Pressable accessibilityRole="button" style={styles.assistantAction}
                      onPress={() => openAssistantService(message.bookingDraft.servicePublicId, message.bookingDraft)}>
                      <Text style={styles.assistantActionText}>Kiểm tra và xác nhận đặt chỗ</Text>
                    </Pressable>
                    <Text style={styles.assistantDraftNote}>Đơn được tạo sau khi bạn xác nhận.</Text>
                  </View>
                )}
              </View>
            ))}
            {assistantMessages.length === 1 && <View style={styles.assistantSuggestions}>{suggestions.map((suggestion) => <Pressable key={suggestion} style={styles.assistantSuggestion} onPress={() => setAssistantInput(suggestion)}><Text style={styles.assistantSuggestionText}>{suggestion}</Text></Pressable>)}</View>}
            {assistantBusy && <ActivityIndicator color={COLORS.blue} style={{ alignSelf: 'flex-start', margin: 12 }} />}
          </ScrollView>
          {assistantError ? <Text accessibilityLiveRegion="polite" style={styles.assistantError}>{assistantError}</Text> : null}
          <View style={styles.assistantComposer}>
            <TextInput accessibilityLabel="Tin nhắn cho trợ lý" editable={!assistantBusy} style={[styles.assistantInput, assistantBusy && styles.buttonDisabled]} value={assistantInput} maxLength={2000} onChangeText={setAssistantInput} onSubmitEditing={() => sendAssistantMessage()} placeholder={assistantBusy ? 'AI đang trả lời…' : 'Hỏi về chuyến đi…'} returnKeyType="send" />
            <Pressable disabled={assistantBusy} accessibilityRole="button" accessibilityLabel="Gửi tin nhắn cho trợ lý" style={[styles.chatSend, assistantBusy && styles.buttonDisabled]} onPress={() => sendAssistantMessage()}><Ionicons name="send" color={COLORS.white} size={19} /></Pressable>
          </View>
        </KeyboardAvoidingView>
      );
    }
    if (accountPage === 'profile') {
      return (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable style={styles.subpageBack} onPress={() => setAccountPage(null)}><ArrowLeft color={COLORS.blue} size={20} /><Text style={styles.subpageBackText}>Tài khoản</Text></Pressable>
          <Text style={styles.pageTitle}>Thông tin cá nhân</Text><Text style={styles.pageSubtitle}>Đồng bộ với tài khoản trên website VinTravel.</Text>
          <View style={styles.formCard}>
            <View style={styles.avatarEditor}>
              <ProfileAvatar user={user} />
              <Pressable accessibilityRole="button" accessibilityLabel="Đổi ảnh đại diện" disabled={avatarBusy || busy}
                style={styles.secondaryButton} onPress={changeAvatar}>
                <Text style={styles.secondaryButtonText}>{avatarBusy ? 'Đang tải ảnh…' : 'Đổi ảnh đại diện'}</Text>
              </Pressable>
            </View>
            <Text style={styles.label}>Họ và tên</Text><TextInput style={styles.input} value={profileForm.fullName} onChangeText={(fullName) => setProfileForm((current) => ({ ...current, fullName }))} />
            <Text style={styles.label}>Số điện thoại</Text><TextInput style={styles.input} keyboardType="phone-pad" value={profileForm.phone} onChangeText={(phone) => setProfileForm((current) => ({ ...current, phone }))} />
            <Text style={styles.label}>Địa chỉ</Text><TextInput style={styles.input} value={profileForm.address} onChangeText={(address) => setProfileForm((current) => ({ ...current, address }))} />
            <Text style={styles.readOnlyText}>Email: {user?.email || 'Chưa cập nhật'}</Text>
            <Pressable style={styles.primaryButton} onPress={saveProfile} disabled={busy || avatarBusy}>{busy ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryButtonText}>Lưu thay đổi</Text>}</Pressable>
          </View>
        </ScrollView>
      );
    }
    if (accountPage === 'notifications') {
      return (
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable style={styles.subpageBack} onPress={() => setAccountPage(null)}><ArrowLeft color={COLORS.blue} size={20} /><Text style={styles.subpageBackText}>Tài khoản</Text></Pressable>
          <Text style={styles.pageTitle}>Thông báo</Text><Text style={styles.pageSubtitle}>Cập nhật đơn hàng, thanh toán và hỗ trợ.</Text>
          {notifications.length ? notifications.map((notification) => (
            <Pressable key={String(notification.id || notification.publicId)} style={[styles.listCard, !notification.read && styles.listCardUnread]} onPress={async () => { if (!notification.read) { await request('/notifications/' + notification.id + '/read', { method: 'POST' }); setNotifications((items) => items.map((item) => item.id === notification.id ? { ...item, read: true } : item)); } }}>
              <View style={styles.listIcon}><Bell color={notification.read ? COLORS.muted : COLORS.blue} size={20} /></View><View style={styles.listCopy}><Text style={styles.listTitle}>{notification.title || 'Thông báo VinTravel'}</Text><Text style={styles.listText}>{notification.body || ''}</Text></View>
            </Pressable>
          )) : <EmptyState title="Chưa có thông báo" description="Thông báo mới sẽ xuất hiện tại đây." />}
        </ScrollView>
      );
    }
    if (accountPage === 'reviews') {
      return (
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable style={styles.subpageBack} onPress={() => setAccountPage(null)}><ArrowLeft color={COLORS.blue} size={20} /><Text style={styles.subpageBackText}>Tài khoản</Text></Pressable>
          <Text style={styles.pageTitle}>Đánh giá của tôi</Text><Text style={styles.pageSubtitle}>Các trải nghiệm đã đánh giá được đồng bộ với website.</Text>
          {myReviews.length ? myReviews.map((review) => (
            <View key={String(publicIdOf(review))} style={styles.reviewCard}>
              <View style={styles.reviewCardTop}><Text style={styles.reviewService} numberOfLines={2}>{review?.serviceName || review?.service_name || 'Dịch vụ VinTravel'}</Text><View style={styles.reviewStars}>{Array.from({ length: 5 }).map((_, index) => <Star key={index} color={index < Number(review?.rating || 0) ? '#FBBF24' : '#D1D5DB'} size={16} />)}</View></View>
              <Text style={styles.reviewComment}>{review?.comment || 'Không có nhận xét.'}</Text>
              <Text style={styles.reviewDate}>{review?.createdAt || review?.created_at ? new Date(review?.createdAt || review?.created_at).toLocaleDateString('vi-VN') : ''}</Text>
            </View>
          )) : <EmptyState title="Chưa có đánh giá" description="Bạn có thể đánh giá sau khi đơn đặt chỗ hoàn thành." action="Xem đơn hàng" onAction={() => { setAccountPage(null); setTab('orders'); }} />}
        </ScrollView>
      );
    }
    if (accountPage === 'support') {
      return (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable style={styles.subpageBack} onPress={() => setAccountPage(null)}><ArrowLeft color={COLORS.blue} size={20} /><Text style={styles.subpageBackText}>Tài khoản</Text></Pressable>
          <Text style={styles.pageTitle}>Trung tâm hỗ trợ</Text><Text style={styles.pageSubtitle}>Tạo yêu cầu và theo dõi phản hồi từ VinTravel.</Text>
          <View style={styles.formCard}><Text style={styles.label}>Tiêu đề</Text><TextInput style={styles.input} value={supportForm.subject} onChangeText={(subject) => setSupportForm((current) => ({ ...current, subject }))} placeholder="Bạn cần hỗ trợ vấn đề gì?" /><Text style={styles.label}>Nội dung</Text><TextInput style={[styles.input, styles.multilineInput]} multiline value={supportForm.body} onChangeText={(body) => setSupportForm((current) => ({ ...current, body }))} placeholder="Mô tả chi tiết để chúng tôi hỗ trợ nhanh hơn" /><Pressable style={styles.primaryButton} onPress={createTicket}>{busy ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryButtonText}>Gửi yêu cầu hỗ trợ</Text>}</Pressable></View>
          <Text style={styles.listSectionTitle}>Yêu cầu gần đây</Text>
          {tickets.length ? tickets.map((entry) => { const ticket = entry.ticket || entry; return <View key={String(publicIdOf(ticket))} style={styles.listCard}><View style={styles.listIcon}><HelpCircle color={COLORS.orange} size={20} /></View><View style={styles.listCopy}><Text style={styles.listTitle}>{ticket.subject || entry.ticketCode || entry.ticket_code || 'Yêu cầu hỗ trợ'}</Text><Text style={styles.listText}>{statusLabel(ticket.status)} · {entry.lastMessagePreview || entry.last_message_preview || 'Đang chờ xử lý'}</Text></View></View>; }) : <Text style={styles.mutedCentered}>Bạn chưa gửi yêu cầu hỗ trợ nào.</Text>}
        </ScrollView>
      );
    }
    if (accountPage === 'messages') {
      if (selectedConversation) {
        return (
          <View style={styles.chatScreen}>
            <View style={styles.chatHeader}><Pressable style={styles.backButton} onPress={() => { setSelectedConversation(null); setMessages([]); }}><ArrowLeft color={COLORS.blue} size={20} /></Pressable><View><Text style={styles.chatTitle}>{selectedConversation.partnerName || selectedConversation.partner_name || selectedConversation.subject || 'Đối tác VinTravel'}</Text><Text style={styles.chatSubtitle}>Hỗ trợ về dịch vụ và đặt chỗ</Text></View></View>
            <ScrollView contentContainerStyle={styles.chatMessages}>{messages.length ? messages.map((message, index) => { const mine = String(message.senderType || message.sender_type || '').toLowerCase() === 'user'; return <View key={String(message.publicId || message.id || index)} style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}><Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>{message.body || message.content || ''}</Text></View>; }) : <EmptyState title="Bắt đầu trò chuyện" description="Gửi tin nhắn để trao đổi trực tiếp với đối tác." />}</ScrollView>
            <View style={styles.chatComposer}><TextInput style={styles.chatInput} value={messageText} onChangeText={setMessageText} placeholder="Nhập tin nhắn..." /><Pressable style={styles.chatSend} onPress={sendMessage}><Ionicons name="send" color={COLORS.white} size={19} /></Pressable></View>
          </View>
        );
      }
      return (
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable style={styles.subpageBack} onPress={() => setAccountPage(null)}><ArrowLeft color={COLORS.blue} size={20} /><Text style={styles.subpageBackText}>Tài khoản</Text></Pressable>
          <Text style={styles.pageTitle}>Tin nhắn đối tác</Text><Text style={styles.pageSubtitle}>Lịch sử trao đổi được lưu đồng bộ với website.</Text>
          {conversations.length ? conversations.map((conversation) => <Pressable key={String(publicIdOf(conversation))} style={styles.listCard} onPress={() => openConversation(conversation)}><View style={styles.listIcon}><Chatbubble color={COLORS.blue} size={20} /></View><View style={styles.listCopy}><Text style={styles.listTitle}>{conversation.partnerName || conversation.partner_name || conversation.subject || 'Đối tác VinTravel'}</Text><Text style={styles.listText} numberOfLines={1}>{conversation.lastMessage?.body || conversation.last_message?.body || 'Mở cuộc trò chuyện'}</Text></View><ChevronRight color={COLORS.muted} size={18} /></Pressable>) : <EmptyState title="Chưa có cuộc trò chuyện" description="Bạn có thể chat với đối tác từ trang chi tiết dịch vụ trên website hoặc sau khi đặt chỗ." />}
        </ScrollView>
      );
    }
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profileCard}>
          <ProfileAvatar user={user} />
          <Text style={styles.profileName}>{user?.name || user?.fullName || user?.full_name || 'Người dùng VinTravel'}</Text>
          <Text style={styles.profileEmail}>{user?.email || user?.phone || ''}</Text>
        </View>
        <View style={styles.accountMenu}>
          {[
            ['assistant', 'Trợ lý du lịch thông minh', 'Lên lịch trình và tìm dịch vụ phù hợp', Sparkles, '#2563EB'],
            ['trips', 'Lịch trình của tôi', 'Xem hoạt động và đơn đặt chỗ theo ngày', CalendarDays, COLORS.blue],
            ['profile', 'Thông tin tài khoản', 'Cập nhật hồ sơ cá nhân', PersonCircle, COLORS.blue],
            ['notifications', 'Thông báo', `${notifications.filter((item) => !item.read).length} thông báo chưa đọc`, Bell, COLORS.orange],
            ['reviews', 'Đánh giá của tôi', `${myReviews.length} đánh giá đã gửi`, Star, '#F59E0B'],
            ['messages', 'Tin nhắn đối tác', `${conversations.length} cuộc trò chuyện`, Chatbubble, COLORS.green],
            ['support', 'Trung tâm hỗ trợ', `${tickets.length} yêu cầu đã gửi`, HelpCircle, '#7C3AED'],
          ].map(([key, title, subtitle, Icon, color]) => <Pressable key={key} style={styles.accountMenuItem} onPress={() => setAccountPage(key)}><View style={[styles.accountMenuIcon, { backgroundColor: color + '16' }]}><Icon color={color} size={22} /></View><View style={styles.listCopy}><Text style={styles.listTitle}>{title}</Text><Text style={styles.listText}>{subtitle}</Text></View><ChevronRight color={COLORS.muted} size={19} /></Pressable>)}
        </View>
        <View style={styles.syncBanner}><Checkmark color={COLORS.green} size={21} /><View style={styles.listCopy}><Text style={styles.syncTitle}>Đã đồng bộ với website</Text><Text style={styles.syncText}>Đơn hàng, yêu thích, chat và thông báo dùng chung dữ liệu.</Text></View></View>
        <Pressable style={styles.logoutButton} onPress={logout}><LogOut color={COLORS.red} size={19} /><Text style={styles.logoutText}>Đăng xuất</Text></Pressable>
      </ScrollView>
    );
  };

  if (assistantOpen) {
    return <SafeAreaView style={[styles.screen, assistantViewport ? { height: assistantViewport } : null]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.deepBlue} />
      {renderAccount()}
    </SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <View style={styles.topBar}>
        <Brand />
        <View style={styles.headerActions}>
          <View style={styles.headerStatus}><View style={styles.onlineDot} /><Text style={styles.headerStatusText}>Đang hoạt động</Text></View>
          <Pressable style={styles.headerIcon} onPress={() => { setTab('account'); setAccountPage(token ? 'notifications' : null); }}><Bell color={COLORS.deepBlue} size={20} /></Pressable>
        </View>
      </View>
      <View style={styles.main}>
        {tab === 'nearby' ? (
          <NearbyView request={request} coordinates={userLocation} radius={nearbyRadius} setRadius={setNearbyRadius}
            locating={locating} locationError={locationError} onLocate={() => locateMe(true)}
            onBack={() => setTab('home')} onSelect={setSelected} isFavorite={isFavorite} onToggleFavorite={toggleFavorite} onOpenAr={openAr} />
        ) : tab === 'guides' ? renderGuideLibrary() : tab === 'home' ? renderHome() : tab === 'search' ? renderSearch() : tab === 'favorites' ? renderFavorites() : tab === 'orders' ? renderOrders() : renderAccount()}
      </View>
      {tab !== 'nearby' && !(tab === 'account' && accountPage === 'trips') && <Pressable accessibilityRole="button" accessibilityLabel="Mở trợ lý AI" style={styles.assistantFab} onPress={() => {
        assistantReturnTab.current = tab;
        assistantFollowLatest.current = true;
        setTab('account');
        setAccountPage('assistant');
      }}><Sparkles color={COLORS.white} size={23} /></Pressable>}
      <View style={styles.tabBar}>
        {tabs.map(([key, label, Icon]) => {
          const active = tab === key || (['nearby', 'guides'].includes(tab) && key === 'home');
          return (
          <Pressable key={key} style={styles.tabItem} onPress={() => { setTab(key); if (key !== 'account') setAccountPage(null); if (key === 'orders' && token) loadOrders(); }}>
            <View style={[styles.tabIconWrap, active && styles.tabIconWrapActive]}><Icon color={active ? COLORS.white : COLORS.muted} size={20} strokeWidth={active ? 2.5 : 2} /></View>
            <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
          </Pressable>
          );
        })}
      </View>
      {arOverlay}
    </SafeAreaView>
  );
}

function NearbyView({
  request, coordinates, radius, setRadius, locating, locationError, onLocate,
  onBack, onSelect, isFavorite, onToggleFavorite, onOpenAr,
}) {
  const [report, setReport] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const lookup = coordinates
    ? `latitude=${coordinates.latitude.toFixed(4)}&longitude=${coordinates.longitude.toFixed(4)}&radiusKm=${radius}`
    : '';

  useEffect(() => {
    if (!lookup) return;
    let active = true;
    request('/services/nearby?' + lookup).then((data) => {
      if (active) setReport({ lookup, attempt, rows: toList(data) });
    }).catch((error) => {
      if (active) setReport({ lookup, attempt, error: error.message || 'Không tải được dịch vụ gần đây.' });
    });
    return () => { active = false; };
  }, [request, lookup, attempt]);

  const current = report?.lookup === lookup && report?.attempt === attempt ? report : null;

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable accessibilityRole="button" style={styles.subpageBack} onPress={onBack}>
          <ArrowLeft color={COLORS.blue} size={20} /><Text style={styles.subpageBackText}>Khám phá</Text>
        </Pressable>
        <LinearGradient colors={[COLORS.deepBlue, COLORS.blue]} style={styles.pageBanner}>
          <View style={styles.pageIcon}><Compass color={COLORS.white} size={24} /></View>
          <Text style={styles.pageTitleLight}>Khám phá gần đây</Text>
          <Text style={styles.pageSubtitleLight}>Dịch vụ có vị trí xác định, sắp xếp từ gần đến xa.</Text>
        </LinearGradient>
        <Pressable accessibilityRole="button" disabled={locating} onPress={onLocate} style={styles.nearbyLocation}>
          {locating ? <ActivityIndicator color={COLORS.blue} /> : <MapPin color={COLORS.blue} size={19} />}
          <Text style={styles.locationButtonText}>{locating ? 'Đang lấy vị trí…' : coordinates ? 'Cập nhật vị trí' : 'Dùng vị trí hiện tại'}</Text>
        </Pressable>
        {locationError && <Text accessibilityLiveRegion="polite" style={styles.notice}>{locationError}</Text>}
        {coordinates && (
          <>
            <Text style={styles.label}>Bán kính tìm kiếm</Text>
            <View style={styles.filterChipRow}>
              {[5, 10, 25, 50, 100].map((value) => (
                <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: radius === value }}
                  onPress={() => setRadius(value)} style={[styles.smallFilterChip, radius === value && styles.smallFilterChipActive]}>
                  <Text style={[styles.smallFilterText, radius === value && styles.smallFilterTextActive]}>{value} km</Text>
                </Pressable>
              ))}
            </View>
            {!current ? <ActivityIndicator color={COLORS.blue} style={styles.nearbyLoading} /> : current.error ? (
              <EmptyState title="Không tải được dịch vụ" description={current.error} action="Thử lại" onAction={() => setAttempt((value) => value + 1)} />
            ) : !current.rows.length ? (
              <EmptyState title="Chưa tìm thấy dịch vụ gần bạn" description="Thử tăng bán kính hoặc tìm theo tên địa điểm." />
            ) : (
              <>
                <Text style={styles.resultCount}>{current.rows.length} dịch vụ gần bạn</Text>
                {current.rows.map(({ service, distanceKm: distance, distance_km: rawDistance }) => {
                  const destination = getCoordinates(service);
                  return (
                    <View key={String(serviceId(service))}>
                      <View style={styles.nearbyResultHeader}>
                        <Text style={styles.locationButtonText}>{Number(distance ?? rawDistance).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km</Text>
                        {destination && (
                          <Pressable accessibilityRole="button"
                            onPress={() => supportsArDirections ? onOpenAr(destination, serviceName(service)) : openDirections(destination)}
                            style={styles.nearbyArButton}>
                            <Compass color={COLORS.blue} size={16} />
                            <Text style={styles.locationButtonText}>{supportsArDirections ? 'Chỉ hướng AR' : 'Chỉ đường'}</Text>
                          </Pressable>
                        )}
                      </View>
                      <ServiceCard item={service} onPress={onSelect} favorite={isFavorite(service)} onToggleFavorite={onToggleFavorite} />
                    </View>
                  );
                })}
              </>
            )}
          </>
        )}
      </ScrollView>

    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  main: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  topBar: { height: 64, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: '#EEF1F4', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  brandVin: { color: COLORS.deepBlue, fontSize: 23, fontWeight: '900', letterSpacing: -0.8 },
  brandVinDark: { color: COLORS.white },
  brandTravel: { color: COLORS.orange, fontSize: 23, fontWeight: '900', letterSpacing: -0.8 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  headerStatus: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#F0FDF4', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999 },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#22C55E' },
  headerStatusText: { color: '#15803D', fontSize: 10, fontWeight: '700' },
  headerIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.paleBlue },
  hero: { position: 'relative', overflow: 'hidden', borderRadius: 24, padding: 22, paddingTop: 24, marginBottom: 18, shadowColor: COLORS.blue, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.24, shadowRadius: 22, elevation: 7 },
  heroGlow: { position: 'absolute', width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(255,255,255,0.12)', right: -75, top: -85 },
  heroBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7 },
  heroBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  heroTitle: { color: COLORS.white, fontSize: 31, fontWeight: '900', lineHeight: 38, marginTop: 18, letterSpacing: -0.9 },
  heroTitleAccent: { color: '#FFD166' },
  heroText: { color: '#E8F1FF', fontSize: 15, lineHeight: 23, marginTop: 9, maxWidth: 310 },
  heroButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: COLORS.white, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, marginTop: 20, shadowColor: '#001A4D', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.18, shadowRadius: 10, elevation: 4 },
  heroButtonText: { color: COLORS.deepBlue, fontSize: 15, fontWeight: '800' },
  heroTrustRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 18 },
  heroTrustItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroTrustText: { color: 'rgba(255,255,255,0.88)', fontSize: 11, fontWeight: '600' },
  promoHero: { position: 'relative', height: 360, overflow: 'hidden', borderRadius: 24, marginBottom: 18, backgroundColor: COLORS.navy, shadowColor: COLORS.navy, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.22, shadowRadius: 22, elevation: 7 },
  promoHeroImage: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  promoHeroOverlay: { ...StyleSheet.absoluteFillObject },
  promoHeroContent: { position: 'absolute', left: 20, right: 20, bottom: 42 },
  promoCounter: { position: 'absolute', right: 14, top: 14, flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(9,18,35,0.72)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  promoCounterActive: { color: COLORS.orange, fontSize: 12, fontWeight: '900' },
  promoCounterText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  promoBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7 },
  promoDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.orange },
  promoBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: '800' },
  promoTitle: { color: COLORS.white, fontSize: 31, lineHeight: 37, fontWeight: '900', letterSpacing: -0.8, marginTop: 16, textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 5 },
  promoSubtitle: { color: '#F1F5F9', fontSize: 15, lineHeight: 21, fontWeight: '600', marginTop: 7, maxWidth: '88%' },
  promoButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: COLORS.orange, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12, marginTop: 18, shadowColor: COLORS.orange, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.32, shadowRadius: 10, elevation: 4 },
  promoButtonText: { color: COLORS.white, fontSize: 14, fontWeight: '900' },
  promoArrow: { position: 'absolute', top: '46%', width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(15,23,42,0.58)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  promoArrowLeft: { left: 10 },
  promoArrowRight: { right: 10 },
  promoDots: { position: 'absolute', bottom: 15, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  promoDotNav: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.45)' },
  promoDotNavActive: { width: 22, backgroundColor: COLORS.orange },
  homeSearchCard: { backgroundColor: COLORS.white, borderRadius: 22, padding: 14, marginBottom: 18, borderWidth: 1, borderColor: '#E4E9F0', shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 20, elevation: 5 },
  homeSearchTabs: { gap: 7, paddingBottom: 13 },
  homeSearchTab: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, borderRadius: 14, backgroundColor: COLORS.paleBlue },
  homeSearchTabActive: { backgroundColor: COLORS.deepBlue, shadowColor: COLORS.deepBlue, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.22, shadowRadius: 8, elevation: 3 },
  homeSearchTabText: { color: COLORS.deepBlue, fontSize: 12, fontWeight: '900' },
  homeSearchTabTextActive: { color: COLORS.white },
  homeSearchField: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#DCE3EB', borderRadius: 15, paddingHorizontal: 13, backgroundColor: '#FBFCFE' },
  homeSearchFieldCopy: { flex: 1 },
  homeFieldLabel: { color: COLORS.muted, fontSize: 9, fontWeight: '900', letterSpacing: 0.7 },
  homeFieldInput: { color: COLORS.ink, fontSize: 15, fontWeight: '700', minHeight: 36, paddingVertical: 4 },
  homeRouteFields: { gap: 8, position: 'relative' },
  homeRouteJoin: { position: 'absolute', left: 22, top: 55, zIndex: 3, alignItems: 'center' },
  homeRouteJoinLine: { width: 1, height: 18, backgroundColor: '#BBD0F5' },
  homeDateGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 9 },
  homeDateField: { flexGrow: 1, flexBasis: '47%', minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderColor: '#DCE3EB', borderRadius: 15, paddingHorizontal: 12, backgroundColor: '#FBFCFE' },
  homeDateInput: { color: COLORS.ink, fontSize: 13, fontWeight: '800', minHeight: 34, paddingVertical: 3 },
  homeGuestField: { flexBasis: '100%' },
  homeGuestChoices: { flexDirection: 'row', gap: 7, marginTop: 7 },
  homeGuestChoice: { width: 34, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.paleBlue },
  homeGuestChoiceActive: { backgroundColor: COLORS.deepBlue },
  homeGuestChoiceText: { color: COLORS.deepBlue, fontSize: 12, fontWeight: '900' },
  homeGuestChoiceTextActive: { color: COLORS.white },
  homeSearchSubmit: { minHeight: 51, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: COLORS.orange, borderRadius: 15, marginTop: 10, shadowColor: COLORS.orange, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.28, shadowRadius: 10, elevation: 4 },
  homeSearchSubmitText: { color: COLORS.white, fontSize: 15, fontWeight: '900' },
  quickMenu: { flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: 20, paddingVertical: 14, paddingHorizontal: 6, marginBottom: 24, shadowColor: '#0F172A', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 3 },
  quickItem: { flex: 1, alignItems: 'center', gap: 7 },
  quickIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#DCEAFF' },
  quickText: { color: COLORS.ink, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 14 },
  eyebrow: { color: COLORS.orange, fontSize: 10, fontWeight: '900', letterSpacing: 1.2, marginBottom: 3 },
  sectionTitle: { color: COLORS.navy, fontSize: 22, fontWeight: '900', letterSpacing: -0.5 },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingBottom: 2 },
  seeAllText: { color: COLORS.blue, fontSize: 12, fontWeight: '800' },
  pageBanner: { borderRadius: 22, padding: 20, marginBottom: 14 },
  pageIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  pageTitleLight: { color: COLORS.white, fontSize: 27, fontWeight: '900', letterSpacing: -0.6 },
  pageSubtitleLight: { color: '#DCEAFF', fontSize: 14, lineHeight: 21, marginTop: 6 },
  pageHeadingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  pageHeadingIcon: { width: 50, height: 50, borderRadius: 17, backgroundColor: COLORS.paleBlue, alignItems: 'center', justifyContent: 'center' },
  pageHeadingCopy: { flex: 1 },
  pageTitle: { color: COLORS.navy, fontSize: 25, fontWeight: '900', letterSpacing: -0.5 },
  pageSubtitle: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  card: { backgroundColor: COLORS.white, borderRadius: 20, overflow: 'hidden', marginBottom: 18, borderWidth: 1, borderColor: '#EEF1F4', shadowColor: '#0F172A', shadowOffset: { width: 0, height: 7 }, shadowOpacity: 0.09, shadowRadius: 18, elevation: 4 },
  cardImageWrap: { position: 'relative', height: 190 },
  cardImage: { width: '100%', height: '100%', backgroundColor: COLORS.line },
  cardImageShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 85 },
  imageFallback: { height: 190, backgroundColor: COLORS.paleBlue, alignItems: 'center', justifyContent: 'center' },
  imageFallbackText: { color: COLORS.blue, fontSize: 24, fontWeight: '800' },
  cardBadge: { position: 'absolute', left: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  cardBadgeText: { color: COLORS.ink, fontSize: 11, fontWeight: '800' },
  cardRating: { position: 'absolute', right: 12, top: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(10,27,61,0.86)', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 7 },
  cardRatingText: { color: COLORS.white, fontSize: 11, fontWeight: '800' },
  favoriteButton: { position: 'absolute', right: 12, bottom: 12, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center', shadowColor: '#0F172A', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 3 },
  cardBody: { padding: 16 },
  chip: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.paleOrange, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 10 },
  chipText: { color: COLORS.orange, fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },
  cardTitle: { color: COLORS.ink, fontSize: 18, fontWeight: '900', lineHeight: 24, letterSpacing: -0.25 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  cardMeta: { flexShrink: 1, color: COLORS.muted, fontSize: 13 },
  cardFooter: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#F0F2F5' },
  priceLabel: { color: COLORS.muted, fontSize: 10, fontWeight: '600', marginBottom: 2 },
  price: { color: COLORS.orange, fontSize: 19, fontWeight: '900', letterSpacing: -0.3 },
  rating: { color: '#B7791F', fontSize: 14, fontWeight: '700' },
  cardArrow: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.deepBlue, alignItems: 'center', justifyContent: 'center' },
  notice: { color: '#B42318', backgroundColor: '#FEF3F2', borderRadius: 14, padding: 13, marginBottom: 16, lineHeight: 20, borderWidth: 1, borderColor: '#FECDCA' },
  searchRow: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  locationButton: { flex: 1, minHeight: 45, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1.5, borderColor: COLORS.blue, borderRadius: 13, paddingHorizontal: 10, backgroundColor: COLORS.white },
  locationButtonActive: { backgroundColor: COLORS.blue },
  locationButtonText: { color: COLORS.blue, fontSize: 13, fontWeight: '800' },
  locationButtonTextActive: { color: COLORS.white },
  distanceLabel: { color: COLORS.blue, fontSize: 12, fontWeight: '800', marginBottom: 6, marginLeft: 4 },
  searchInputWrap: { flex: 1, height: 54, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#DDE3EA', borderRadius: 16, paddingHorizontal: 14, shadowColor: '#0F172A', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2 },
  searchInput: { flex: 1, height: 52, color: COLORS.ink, fontSize: 15 },
  searchButton: { width: 54, height: 54, borderRadius: 17, backgroundColor: COLORS.orange, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.orange, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.28, shadowRadius: 10, elevation: 4 },
  searchButtonText: { color: COLORS.white, fontWeight: '800', fontSize: 16 },
  typeFilterScroll: { marginBottom: 18, marginHorizontal: -16 },
  typeFilterContent: { paddingHorizontal: 16, gap: 8 },
  typeFilterChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#DCE3EB' },
  typeFilterChipActive: { backgroundColor: COLORS.deepBlue, borderColor: COLORS.deepBlue },
  typeFilterText: { color: COLORS.deepBlue, fontSize: 12, fontWeight: '800' },
  typeFilterTextActive: { color: COLORS.white },
  emptyState: { alignItems: 'center', paddingVertical: 52, paddingHorizontal: 24 },
  emptyIconWrap: { width: 72, height: 72, borderRadius: 24, backgroundColor: COLORS.paleBlue, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { color: COLORS.ink, fontSize: 20, fontWeight: '900', marginTop: 15 },
  emptyText: { color: COLORS.muted, fontSize: 15, textAlign: 'center', lineHeight: 22, marginTop: 8 },
  secondaryButton: { borderWidth: 1.5, borderColor: COLORS.blue, borderRadius: 13, paddingHorizontal: 17, paddingVertical: 11, marginTop: 18 },
  secondaryButtonText: { color: COLORS.blue, fontWeight: '700' },
  authScroll: { paddingBottom: 32 },
  authCard: { margin: 16, padding: 20, backgroundColor: COLORS.white, borderRadius: 22, borderWidth: 1, borderColor: '#EEF1F4', overflow: 'hidden', shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.09, shadowRadius: 20, elevation: 4 },
  authVisual: { margin: -20, marginBottom: 4, padding: 22, minHeight: 150, justifyContent: 'flex-end' },
  authIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  authVisualText: { color: '#DCEAFF', fontSize: 13, marginTop: 7 },
  authTitle: { color: COLORS.navy, fontSize: 24, fontWeight: '900', marginTop: 24 },
  authSubtitle: { color: COLORS.muted, fontSize: 15, lineHeight: 22, marginTop: 8, marginBottom: 20 },
  authError: { color: '#B42318', backgroundColor: '#FEF3F2', borderWidth: 1, borderColor: '#FECDCA', borderRadius: 12, padding: 11, fontSize: 12, lineHeight: 18, marginBottom: 15 },
  label: { color: COLORS.ink, fontSize: 14, fontWeight: '700', marginBottom: 7 },
  input: { backgroundColor: '#FAFBFC', borderWidth: 1, borderColor: '#D7DCE1', borderRadius: 14, height: 50, paddingHorizontal: 14, fontSize: 15, marginBottom: 14, color: COLORS.ink },
  formError: { color: '#DC2626', fontSize: 12, lineHeight: 18, marginTop: -5, marginBottom: 12 },
  primaryButton: { minHeight: 52, borderRadius: 14, backgroundColor: COLORS.blue, alignItems: 'center', justifyContent: 'center', marginTop: 5, shadowColor: COLORS.blue, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.22, shadowRadius: 10, elevation: 3 },
  primaryButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  buttonDisabled: { opacity: 0.6 },
  apiHint: { color: COLORS.muted, fontSize: 12, marginTop: 16 },
  secureNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 15 },
  secureNoteText: { color: COLORS.muted, fontSize: 11 },
  authLinks: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  authLinkText: { color: COLORS.muted, fontSize: 13, fontWeight: '700' },
  authLinkStrong: { color: COLORS.blue, fontSize: 13, fontWeight: '900' },
  authBackLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16, paddingVertical: 6 },
  otpInput: { textAlign: 'center', fontSize: 23, fontWeight: '900', letterSpacing: 8 },
  genderRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  genderChip: { flex: 1, borderWidth: 1, borderColor: '#D8E1EC', borderRadius: 12, alignItems: 'center', paddingVertical: 10, backgroundColor: '#FAFBFC' },
  genderChipActive: { backgroundColor: COLORS.deepBlue, borderColor: COLORS.deepBlue },
  genderText: { color: COLORS.deepBlue, fontSize: 13, fontWeight: '800' },
  genderTextActive: { color: COLORS.white },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, marginBottom: 12 },
  termsText: { flex: 1, color: COLORS.muted, fontSize: 12, lineHeight: 18 },
  detailHeader: { height: 64, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: '#EEF1F4', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14 },
  headerTitle: { color: COLORS.navy, fontSize: 18, fontWeight: '900' },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.paleBlue, alignItems: 'center', justifyContent: 'center' },
  backSpacer: { width: 40 },
  detailContent: { paddingBottom: 38 },
  heroImage: { width: '100%', height: 270, backgroundColor: COLORS.line },
  detailCard: { backgroundColor: COLORS.white, margin: 16, marginTop: -20, marginBottom: 0, padding: 19, borderRadius: 22, borderWidth: 1, borderColor: '#EEF1F4', shadowColor: '#0F172A', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 5 },
  directionActions: { marginTop: 12, gap: 8 },
  arDirectionsButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 11, minHeight: 44 },
  arDirectionsText: { color: COLORS.white, fontSize: 14, fontWeight: '800' },
  mapDirectionsButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderColor: '#CFE0FF', backgroundColor: COLORS.paleBlue, borderRadius: 12, paddingVertical: 10, minHeight: 44 },
  mapDirectionsText: { color: COLORS.blue, fontSize: 13, fontWeight: '800' },
  roomBox: { backgroundColor: COLORS.white, margin: 16, marginBottom: 0, padding: 18, borderRadius: 20, borderWidth: 1, borderColor: '#EEF1F4' },
  roomOption: { borderWidth: 1.5, borderColor: COLORS.line, borderRadius: 15, padding: 14, marginBottom: 10 },
  roomOptionActive: { borderColor: COLORS.blue, backgroundColor: COLORS.paleBlue },
  roomOptionDisabled: { opacity: 0.45 },
  roomOptionTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  roomName: { flex: 1, color: COLORS.ink, fontSize: 15, fontWeight: '900' },
  roomPrice: { color: COLORS.orange, fontSize: 14, fontWeight: '900' },
  detailTitle: { color: COLORS.ink, fontSize: 25, fontWeight: '900', lineHeight: 32, letterSpacing: -0.5 },
  detailPrice: { color: COLORS.orange, fontSize: 22, fontWeight: '900', marginTop: 15 },
  description: { color: COLORS.muted, fontSize: 15, lineHeight: 23, marginTop: 15 },
  bookingBox: { backgroundColor: COLORS.white, margin: 16, padding: 18, borderRadius: 20, borderWidth: 1, borderColor: '#EEF1F4' },
  dateRow: { flexDirection: 'row', gap: 10 },
  dateField: { flex: 1 },
  dateSelect: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11 },
  dateSelectActive: { borderColor: COLORS.blue, backgroundColor: COLORS.paleBlue },
  dateSelectText: { color: COLORS.ink, fontSize: 13, fontWeight: '800' },
  availabilityBox: { marginBottom: 14, borderRadius: 15, borderWidth: 1, borderColor: '#DDE7F4', backgroundColor: '#F8FBFF', paddingVertical: 12 },
  availabilityHeadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, marginBottom: 9 },
  availabilityHeading: { color: COLORS.navy, fontSize: 13, fontWeight: '900' },
  dateChipRow: { gap: 8, paddingHorizontal: 12 },
  dateChip: { minWidth: 74, borderRadius: 13, borderWidth: 1, borderColor: '#C9D8EB', backgroundColor: COLORS.white, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 7 },
  dateChipDisabled: { opacity: 0.35, backgroundColor: '#E5E7EB' },
  dateChipSelected: { backgroundColor: COLORS.blue, borderColor: COLORS.blue },
  dateChipWeekday: { color: COLORS.muted, fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  dateChipDay: { color: COLORS.ink, fontSize: 14, fontWeight: '900', marginTop: 2 },
  dateChipRemaining: { color: COLORS.green, fontSize: 9, fontWeight: '800', marginTop: 3 },
  dateChipSelectedText: { color: COLORS.white },
  dateChipUnavailableText: { color: COLORS.red },
  availabilityHint: { color: COLORS.muted, fontSize: 10, lineHeight: 15, paddingHorizontal: 12, marginTop: 9 },
  orderCard: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#EEF1F4', borderRadius: 18, padding: 16, marginBottom: 14, shadowColor: '#0F172A', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 2 },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderCode: { color: COLORS.blue, fontSize: 13, fontWeight: '800' },
  statusChip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  statusText: { color: COLORS.ink, fontSize: 11, fontWeight: '700' },
  orderTitle: { color: COLORS.ink, fontSize: 17, fontWeight: '900', marginTop: 14 },
  orderBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  inlineLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  inlineLinkText: { color: COLORS.blue, fontSize: 12, fontWeight: '800' },
  orderHero: { borderRadius: 22, padding: 22, marginBottom: 16, alignItems: 'flex-start' },
  orderHeroCode: { color: COLORS.white, fontSize: 20, fontWeight: '900', marginTop: 14 },
  orderHeroStatus: { color: '#DCEAFF', fontSize: 14, marginTop: 5 },
  detailLine: { color: COLORS.ink, fontSize: 14, lineHeight: 23 },
  divider: { height: 1, backgroundColor: COLORS.line, marginVertical: 14 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: COLORS.navy, fontSize: 16, fontWeight: '800' },
  totalValue: { color: COLORS.orange, fontSize: 20, fontWeight: '900' },
  paymentStatus: { color: COLORS.muted, marginTop: 8, fontSize: 13 },
  paymentChoiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  paymentChoice: { flexBasis: '46%', flexGrow: 1, borderWidth: 1.5, borderColor: COLORS.line, borderRadius: 13, alignItems: 'center', paddingVertical: 12 },
  paymentChoiceActive: { borderColor: COLORS.blue, backgroundColor: COLORS.paleBlue },
  paymentChoiceText: { color: COLORS.deepBlue, fontWeight: '900' },
  qrImage: { width: '100%', height: 320, marginTop: 12, borderRadius: 16, backgroundColor: COLORS.white },
  paymentLoader: { marginVertical: 24 },
  ratingRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  dangerButton: { flexDirection: 'row', gap: 8, borderWidth: 1, borderColor: '#FECDD3', backgroundColor: '#FFF1F2', borderRadius: 14, minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  dangerButtonText: { color: COLORS.red, fontSize: 15, fontWeight: '800' },
  profileCard: { backgroundColor: COLORS.deepBlue, borderRadius: 22, padding: 26, alignItems: 'center', marginBottom: 16, shadowColor: COLORS.deepBlue, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.22, shadowRadius: 18, elevation: 5 },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: COLORS.orange, borderWidth: 4, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: '100%', height: '100%', borderRadius: 38 },
  avatarEditor: { alignItems: 'center', gap: 8 },
  paymentDetails: { gap: 5 },
  avatarText: { color: COLORS.white, fontSize: 32, fontWeight: '800' },
  profileName: { color: COLORS.white, fontSize: 22, fontWeight: '900', marginTop: 14 },
  profileEmail: { color: '#D8E3F5', fontSize: 14, marginTop: 5 },
  infoCard: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#EEF1F4', borderRadius: 18, padding: 18, marginBottom: 16 },
  infoTitle: { color: COLORS.navy, fontSize: 18, fontWeight: '900', marginBottom: 10 },
  infoText: { color: COLORS.ink, fontSize: 15, lineHeight: 25 },
  multilineInput: { minHeight: 110, height: 110, paddingTop: 13, textAlignVertical: 'top' },
  formCard: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#EEF1F4', borderRadius: 18, padding: 18, marginTop: 18 },
  readOnlyText: { color: COLORS.muted, fontSize: 13, marginBottom: 12 },
  subpageBack: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 18 },
  subpageBackText: { color: COLORS.blue, fontWeight: '800' },
  listCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#EEF1F4', borderRadius: 16, padding: 14, marginTop: 12 },
  listCardUnread: { borderColor: '#BBD7FF', backgroundColor: '#F5F9FF' },
  listIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: COLORS.paleBlue, alignItems: 'center', justifyContent: 'center' },
  listCopy: { flex: 1 },
  listTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '800' },
  listText: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 3 },
  listSectionTitle: { color: COLORS.navy, fontSize: 18, fontWeight: '900', marginTop: 24 },
  mutedCentered: { color: COLORS.muted, textAlign: 'center', marginTop: 20 },
  accountMenu: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#EEF1F4', borderRadius: 19, overflow: 'hidden' },
  accountMenuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderBottomWidth: 1, borderBottomColor: '#F0F2F5' },
  accountMenuIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  syncBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0', borderRadius: 15, padding: 14, marginTop: 16 },
  syncTitle: { color: '#166534', fontSize: 14, fontWeight: '800' },
  syncText: { color: '#4B7A59', fontSize: 12, lineHeight: 17, marginTop: 3 },
  chatScreen: { flex: 1, backgroundColor: COLORS.bg },
  chatHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.white, padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.line },
  chatTitle: { color: COLORS.navy, fontSize: 16, fontWeight: '900' },
  chatSubtitle: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  chatMessages: { flexGrow: 1, padding: 16, justifyContent: 'flex-end' },
  bubble: { maxWidth: '82%', borderRadius: 17, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 9 },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: COLORS.blue, borderBottomRightRadius: 5 },
  bubbleOther: { alignSelf: 'flex-start', backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, borderBottomLeftRadius: 5 },
  bubbleText: { color: COLORS.ink, fontSize: 14, lineHeight: 20 },
  bubbleTextMine: { color: COLORS.white },
  chatComposer: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.line },
  chatInput: { flex: 1, height: 46, borderRadius: 23, backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.line, paddingHorizontal: 16 },
  chatSend: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.blue, alignItems: 'center', justifyContent: 'center' },
  assistantScreen: { flex: 1, backgroundColor: '#F3F7FF' },
  assistantHistory: { flex: 1, minHeight: 0 },
  assistantError: { color: '#B42318', backgroundColor: '#FEF3F2', paddingHorizontal: 14, paddingVertical: 8 },
  assistantHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 15, backgroundColor: COLORS.deepBlue },
  assistantBack: { backgroundColor: '#244A99' },
  assistantHeaderTitle: { color: COLORS.white, fontSize: 16, fontWeight: '900' },
  assistantHeaderText: { color: '#C9D9FF', fontSize: 11, marginTop: 2 },
  assistantMessages: { padding: 14, paddingBottom: 24 },
  assistantBubble: { maxWidth: '92%', borderRadius: 19, padding: 13, marginBottom: 11 },
  assistantBubbleUser: { alignSelf: 'flex-end', backgroundColor: COLORS.blue, borderBottomRightRadius: 5 },
  assistantBubbleBot: { alignSelf: 'flex-start', width: '92%', backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#DDE7F7', borderBottomLeftRadius: 5 },
  assistantBubbleText: { color: COLORS.ink, fontSize: 14, lineHeight: 21 },
  assistantBubbleTextUser: { color: COLORS.white },
  assistantPlanLine: { color: '#334155', fontSize: 12, lineHeight: 18, marginTop: 7 },
  assistantRecommendation: { width: '100%', borderRadius: 14, borderWidth: 1, borderColor: '#DBE7FA', backgroundColor: '#F8FBFF', padding: 8, marginTop: 9 },
  assistantRecommendationMain: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  assistantRecommendationImage: { width: 58, height: 58, borderRadius: 10, backgroundColor: COLORS.paleBlue },
  assistantImageFallback: { alignItems: 'center', justifyContent: 'center' },
  assistantRecommendationName: { color: COLORS.navy, fontSize: 12, lineHeight: 17, fontWeight: '800' },
  assistantRecommendationMeta: { color: COLORS.orange, fontSize: 10, fontWeight: '700', marginTop: 4 },
  assistantViewDetail: { color: COLORS.blue, fontSize: 10, fontWeight: '700', marginTop: 4 },
  assistantChooseButton: { minHeight: 44, marginTop: 8, borderRadius: 10, backgroundColor: COLORS.blue, alignItems: 'center', justifyContent: 'center' },
  assistantChooseText: { color: COLORS.white, fontSize: 11, fontWeight: '900' },
  assistantAction: { alignSelf: 'flex-start', backgroundColor: COLORS.blue, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 9, marginTop: 10 },
  assistantActionText: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  assistantDraft: { marginTop: 10, borderRadius: 14, borderWidth: 1, borderColor: '#FED7AA', backgroundColor: '#FFF7ED', padding: 11 },
  assistantDraftTitle: { color: '#9A3412', fontSize: 12, fontWeight: '900' },
  assistantDraftText: { color: '#7C2D12', fontSize: 11, lineHeight: 17, marginTop: 4 },
  assistantDraftNote: { color: COLORS.muted, fontSize: 9, lineHeight: 14, marginTop: 7 },
  assistantSuggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginHorizontal: 4, marginBottom: 12 },
  assistantSuggestion: { borderRadius: 999, borderWidth: 1, borderColor: '#AFCBFA', backgroundColor: COLORS.white, paddingHorizontal: 11, paddingVertical: 8 },
  assistantSuggestionText: { color: COLORS.blue, fontSize: 11, fontWeight: '700' },
  assistantComposer: { flexDirection: 'row', alignItems: 'center', gap: 9, borderTopWidth: 1, borderTopColor: '#DDE5F0', backgroundColor: COLORS.white, paddingHorizontal: 12, paddingVertical: 10 },
  assistantInput: { flex: 1, minWidth: 0, height: 46, borderRadius: 999, backgroundColor: '#F1F5F9', paddingHorizontal: 14, color: COLORS.ink, fontSize: 16 },
  assistantFab: { position: 'absolute', right: 17, bottom: 92, width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.blue, borderWidth: 3, borderColor: COLORS.white, shadowColor: COLORS.blue, shadowOffset: { width: 0, height: 7 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 9 },
  logoutButton: { flexDirection: 'row', gap: 8, borderWidth: 1, borderColor: '#FECDD3', backgroundColor: '#FFF1F2', borderRadius: 14, minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  logoutText: { color: COLORS.red, fontSize: 16, fontWeight: '800' },
  homeSection: { marginTop: 28 },
  horizontalRail: { gap: 13, paddingRight: 10 },
  railCard: { width: 292 },
  destinationCard: { width: 190, height: 230, borderRadius: 20, overflow: 'hidden', backgroundColor: COLORS.navy, position: 'relative' },
  destinationImage: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  destinationShade: { ...StyleSheet.absoluteFillObject },
  destinationCopy: { position: 'absolute', left: 15, right: 15, bottom: 16 },
  destinationName: { color: COLORS.white, fontSize: 20, fontWeight: '900' },
  destinationCount: { color: '#DCEAFF', fontSize: 12, fontWeight: '700', marginTop: 4 },
  guideCard: { width: 300, backgroundColor: COLORS.white, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#E8ECF2' },
  guideCardFullWidth: { width: '100%' },
  guideImage: { width: '100%', height: 155 },
  guideBody: { padding: 16 },
  guideMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  guideCategory: { color: COLORS.orange, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' },
  guideTitle: { color: COLORS.navy, fontSize: 17, lineHeight: 23, fontWeight: '900', marginTop: 9 },
  guideExcerpt: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 7 },
  guideFooter: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 13 },
  guideReadTime: { color: COLORS.muted, fontSize: 12, fontWeight: '600' },
  mobileValueBanner: { marginTop: 28, borderRadius: 20, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 14 },
  mobileValueCopy: { flex: 1 },
  mobileValueTitle: { color: COLORS.white, fontSize: 17, fontWeight: '900' },
  mobileValueText: { color: '#DCEAFF', fontSize: 12, lineHeight: 18, marginTop: 4 },
  voucherSection: { borderRadius: 22, padding: 18, marginBottom: 26, overflow: 'hidden' },
  voucherHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  voucherEyebrow: { color: '#FFD166', fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  voucherTitle: { color: COLORS.white, fontSize: 20, fontWeight: '900', marginTop: 3 },
  voucherRail: { gap: 10, paddingRight: 8 },
  voucherCard: { width: 285, minHeight: 120, backgroundColor: COLORS.white, borderRadius: 17, flexDirection: 'row', overflow: 'hidden' },
  voucherDiscount: { width: 82, backgroundColor: COLORS.orange, alignItems: 'center', justifyContent: 'center' },
  voucherDiscountValue: { color: COLORS.white, fontSize: 22, fontWeight: '900' },
  voucherDiscountLabel: { color: '#FFE4D7', fontSize: 10, fontWeight: '900', marginTop: 2 },
  voucherCopy: { flex: 1, padding: 13 },
  voucherCardTitle: { color: COLORS.navy, fontSize: 14, fontWeight: '900' },
  voucherDescription: { color: COLORS.muted, fontSize: 11, marginTop: 4 },
  voucherCodeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  voucherCode: { color: COLORS.deepBlue, fontSize: 13, fontWeight: '900', letterSpacing: 0.8 },
  voucherTap: { color: COLORS.orange, fontSize: 10, fontWeight: '800' },
  voucherDetails: { backgroundColor: COLORS.white, marginTop: 12, padding: 13, borderRadius: 14, gap: 5 },
  voucherCondition: { color: COLORS.ink, fontSize: 13, lineHeight: 18 },
  transportSearchBox: { gap: 9, marginBottom: 16 },
  routeConnector: { position: 'absolute', left: 25, top: 46, zIndex: 3, alignItems: 'center' },
  routeLine: { height: 20, width: 1, backgroundColor: '#BBD0F5' },
  fullSearchButton: { height: 50, borderRadius: 15, backgroundColor: COLORS.orange, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  fullSearchButtonText: { color: COLORS.white, fontSize: 14, fontWeight: '900' },
  searchToolsRow: { flexDirection: 'row', gap: 9, marginBottom: 16 },
  nearbyEntrance: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#DCE7F7', borderRadius: 16, padding: 13, marginBottom: 14 },
  nearbyLocation: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, backgroundColor: COLORS.paleBlue, marginBottom: 14 },
  nearbyLoading: { marginTop: 22 },
  nearbyResultHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 4, marginBottom: 7 },
  nearbyArButton: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, borderRadius: 12, paddingHorizontal: 10, backgroundColor: COLORS.paleBlue },
  filterButton: { minHeight: 45, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1.5, borderColor: '#C5D3E7', borderRadius: 13, paddingHorizontal: 15, backgroundColor: COLORS.white },
  filterButtonActive: { backgroundColor: COLORS.deepBlue, borderColor: COLORS.deepBlue },
  filterButtonText: { color: COLORS.deepBlue, fontSize: 13, fontWeight: '800' },
  filterButtonTextActive: { color: COLORS.white },
  filterPanel: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#DFE6EF', borderRadius: 18, padding: 16, marginBottom: 18 },
  filterHeadingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  filterTitle: { color: COLORS.navy, fontSize: 17, fontWeight: '900' },
  filterHint: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  resetText: { color: COLORS.blue, fontSize: 12, fontWeight: '900' },
  priceFilterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  priceInput: { flex: 1, flexBasis: 0, minWidth: 0 },
  priceDash: { color: COLORS.muted, marginBottom: 14 },
  filterChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 15 },
  smallFilterChip: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: '#D8E1EC', backgroundColor: '#FAFBFC' },
  smallFilterChipActive: { backgroundColor: COLORS.deepBlue, borderColor: COLORS.deepBlue },
  smallFilterText: { color: COLORS.deepBlue, fontSize: 11, fontWeight: '800' },
  smallFilterTextActive: { color: COLORS.white },
  applyFilterButton: { minHeight: 48, borderRadius: 14, backgroundColor: COLORS.blue, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  resultCount: { color: COLORS.navy, fontSize: 14, fontWeight: '900', marginBottom: 12 },
  detailGallery: { paddingHorizontal: 16, paddingTop: 12, gap: 9 },
  detailGalleryImage: { width: 110, height: 82, borderRadius: 12, backgroundColor: COLORS.line },
  detailFacts: { borderTopWidth: 1, borderTopColor: '#EEF1F4', marginTop: 17, paddingTop: 15, gap: 10 },
  detailFact: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailFactText: { flex: 1, color: COLORS.ink, fontSize: 13, lineHeight: 19 },
  routeInfoCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.paleBlue, borderRadius: 15, padding: 14, marginTop: 16 },
  routeCity: { color: COLORS.navy, fontSize: 14, fontWeight: '900' },
  routeTime: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  routeMiddle: { flex: 1, alignItems: 'center', paddingHorizontal: 10 },
  routeHorizontalLine: { height: 1, width: '100%', backgroundColor: '#A9C7F7', marginTop: 4 },
  routeEnd: { alignItems: 'flex-end' },
  detailListBlock: { marginTop: 18 },
  detailListTitle: { color: COLORS.navy, fontSize: 16, fontWeight: '900', marginBottom: 10 },
  detailTagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  detailTag: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#F0FDF4', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  detailTagText: { color: '#166534', fontSize: 11, fontWeight: '700' },
  includedRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  guideDetailContent: { paddingBottom: 40 },
  guideGalleryImage: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, marginTop: 12 },
  guideHeroImage: { width: '100%', height: 260 },
  guideDetailCard: { backgroundColor: COLORS.white, margin: 16, marginTop: -22, borderRadius: 22, padding: 20, borderWidth: 1, borderColor: '#EEF1F4' },
  guideDetailTitle: { color: COLORS.navy, fontSize: 27, lineHeight: 35, fontWeight: '900', letterSpacing: -0.5, marginTop: 12 },
  guideAuthorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 11 },
  guideAuthor: { color: COLORS.ink, fontSize: 12, fontWeight: '800' },
  guideLead: { color: COLORS.muted, fontSize: 15, lineHeight: 23, fontWeight: '600', marginTop: 18, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: '#EEF1F4' },
  guideSection: { marginTop: 22 },
  guideSectionHeading: { color: COLORS.navy, fontSize: 19, lineHeight: 26, fontWeight: '900' },
  guideSectionBody: { color: COLORS.ink, fontSize: 15, lineHeight: 25, marginTop: 8 },
  reviewCard: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: '#E7EBF0', borderRadius: 17, padding: 16, marginTop: 13 },
  reviewCardTop: { gap: 8 },
  reviewService: { color: COLORS.navy, fontSize: 16, lineHeight: 22, fontWeight: '900' },
  reviewStars: { flexDirection: 'row', gap: 2 },
  reviewComment: { color: COLORS.ink, fontSize: 14, lineHeight: 21, marginTop: 10 },
  reviewDate: { color: COLORS.muted, fontSize: 11, marginTop: 10 },
  tabBar: { height: 78, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: '#EEF1F4', flexDirection: 'row', paddingBottom: Platform.OS === 'ios' ? 9 : 3, shadowColor: '#0F172A', shadowOffset: { width: 0, height: -5 }, shadowOpacity: 0.07, shadowRadius: 14, elevation: 10 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2, gap: 4 },
  tabIconWrap: { width: 35, height: 30, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabIconWrapActive: { backgroundColor: COLORS.blue, shadowColor: COLORS.blue, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 8, elevation: 3 },
  tabText: { color: COLORS.muted, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  tabTextActive: { color: COLORS.blue, fontWeight: '800' },
});



