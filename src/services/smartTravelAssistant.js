import { aiService, publicService } from './api';

const TYPE_LABELS = {
  hotel: 'khách sạn',
  tour: 'tour',
  activity: 'hoạt động',
  combo: 'combo',
  flight: 'vé máy bay',
  train: 'vé tàu',
  bus: 'vé xe',
};

const DESTINATIONS = [
  'Phú Quốc', 'Nha Trang', 'Đà Nẵng', 'Hội An', 'Hạ Long', 'Sapa',
  'Hà Nội', 'TP. Hồ Chí Minh', 'Hồ Chí Minh', 'Đà Lạt', 'Huế', 'Quảng Nam',
];

const normalise = (value = '') => String(value)
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd')
  .toLowerCase();

const priceOf = (item) => Number(item?.price ?? item?.salePrice ?? item?.priceFrom ?? item?.minPrice ?? 0);
const idOf = (item) => item?.publicId || item?.public_id || item?.id;
const typeOf = (item) => String(item?.type || item?.serviceType || '').toLowerCase();

function extractBudget(message) {
  const text = normalise(message).replace(/,/g, '.');
  const million = text.match(/(\d+(?:\.\d+)?)\s*(?:trieu|tr\b)/);
  if (million) return Math.round(Number(million[1]) * 1_000_000);
  const thousand = text.match(/(\d+(?:\.\d+)?)\s*(?:nghin|k\b)/);
  if (thousand) return Math.round(Number(thousand[1]) * 1_000);
  const raw = text.match(/(?:duoi|ngan sach|tam)\s*(\d{6,9})/);
  return raw ? Number(raw[1]) : null;
}
function extractDays(message) {
  const match = normalise(message).match(/(\d+)\s*(?:ngay|n\b)/);
  return match ? Math.min(14, Math.max(1, Number(match[1]))) : null;
}

function extractDestination(message, services) {
  const text = normalise(message);
  const candidates = [...DESTINATIONS, ...services.map((item) => item?.location).filter(Boolean)]
    .sort((a, b) => String(b).length - String(a).length);
  return candidates.find((value) => text.includes(normalise(value))) || null;
}

function extractType(message) {
  const text = normalise(message);
  if (/khach san|resort|phong/.test(text)) return 'hotel';
  if (/may bay|chuyen bay|ve bay/.test(text)) return 'flight';
  if (/tau hoa|ve tau/.test(text)) return 'train';
  if (/xe khach|xe bus|ve xe/.test(text)) return 'bus';
  if (/hoat dong|vui choi|trai nghiem|ve tham quan/.test(text)) return 'activity';
  if (/combo/.test(text)) return 'combo';
  if (/tour/.test(text)) return 'tour';
  return null;
}

function extractPreferences(message) {
  const text = normalise(message);
  return [
    ['gia đình', /gia dinh|tre em|con nho/],
    ['biển', /bien|dao|lan|kayak/],
    ['nghỉ dưỡng', /nghi duong|resort|spa/],
    ['tiết kiệm', /tiet kiem|gia re|re nhat/],
    ['cao cấp', /cao cap|sang trong|vip|5 sao/],
    ['văn hóa', /van hoa|lich su|pho co/],
  ].filter(([, pattern]) => pattern.test(text)).map(([label]) => label);
}

function scoreService(item, intent) {
  const haystack = normalise([
    item?.name, item?.location, item?.description,
    ...(item?.tags || []), ...(item?.amenities || []), ...(item?.includes || []),
  ].filter(Boolean).join(' '));
  let score = Number(item?.rating || 0) + (item?.featured ? 2 : 0);
  if (intent.type && typeOf(item) === intent.type) score += 12;
  if (intent.destination && haystack.includes(normalise(intent.destination))) score += 14;
  if (intent.budget) {
    const price = priceOf(item);
    if (price > 0 && price <= intent.budget) score += 8 - Math.min(5, (intent.budget - price) / intent.budget * 5);
    else if (price > intent.budget) score -= 10;
  }
  intent.preferences.forEach((preference) => {
    if (haystack.includes(normalise(preference))) score += 4;
  });
  return score;
}

function serviceLink(item) {
  const type = typeOf(item) || 'tour';
  return `/service/${type}/${idOf(item)}`;
}

function formatMoney(value) {
  return `${new Intl.NumberFormat('vi-VN').format(Number(value || 0))}đ`;
}

function buildItinerary(intent, ranked) {
  const days = intent.days || 3;
  const hotel = ranked.find((item) => typeOf(item) === 'hotel');
  const experiences = ranked.filter((item) => ['tour', 'activity', 'combo'].includes(typeOf(item)));
  const lines = [];
  for (let day = 1; day <= days; day += 1) {
    const experience = experiences[(day - 1) % Math.max(1, experiences.length)];
    if (day === 1) lines.push(`Ngày ${day}: Di chuyển đến ${intent.destination || 'điểm đến'}, nhận phòng${hotel ? ` tại ${hotel.name}` : ''} và khám phá khu vực trung tâm.`);
    else if (experience) lines.push(`Ngày ${day}: ${experience.name} — dự kiến từ ${formatMoney(priceOf(experience))}.`);
    else lines.push(`Ngày ${day}: Tự do tham quan, thưởng thức ẩm thực địa phương và nghỉ ngơi.`);
  }
  return lines;
}

function supportReply(message) {
  const text = normalise(message);
  if (/huy don|huy dat/.test(text)) return { text: 'Bạn mở “Đặt chỗ của tôi”, chọn đơn còn cho phép hủy và bấm “Hủy đặt chỗ”. Phí hủy sẽ áp dụng theo chính sách của dịch vụ.', action: { label: 'Mở đơn hàng', href: '/my-orders' } };
  if (/thanh toan|momo|vnpay|vietqr/.test(text)) return { text: 'Bạn có thể thanh toán trong trang chi tiết đơn bằng MoMo, VietQR hoặc cổng thanh toán được cấu hình. Trạng thái chỉ đổi sau khi hệ thống xác nhận giao dịch.', action: { label: 'Kiểm tra đơn hàng', href: '/my-orders' } };
  if (/ho tro|khieu nai|su co/.test(text)) return { text: 'Tôi có thể chuyển bạn tới trung tâm hỗ trợ để tạo yêu cầu và theo dõi phản hồi.', action: { label: 'Trung tâm hỗ trợ', href: '/support' } };
  return null;
}

export async function askSmartTravelAssistant(message, history = []) {
  try {
    const aiResponse = await aiService.chat(message, history);
    if (aiResponse?.success && aiResponse.data?.text) return aiResponse.data;
  } catch {
    // Backend/AI chưa sẵn sàng: tiếp tục bằng bộ gợi ý cục bộ bên dưới.
  }
  const support = supportReply(message);
  if (support) return { ...support, recommendations: [], suggestions: ['Gợi ý chuyến đi 3 ngày', 'Tìm khách sạn dưới 3 triệu'] };

  const response = await publicService.getServices({ size: 100 });
  if (!response?.success) throw new Error(response?.error || 'Không tải được dữ liệu dịch vụ');
  const services = Array.isArray(response.data) ? response.data : [];
  const intent = {
    type: extractType(message),
    budget: extractBudget(message),
    days: extractDays(message),
    destination: extractDestination(message, services),
    preferences: extractPreferences(message),
    itinerary: /lich trinh|ke hoach|sap xep|goi y.*ngay/.test(normalise(message)),
  };

  const ranked = services
    .map((item) => ({ item, score: scoreService(item, intent) }))
    .filter(({ item, score }) => score > 0 && (!intent.type || typeOf(item) === intent.type))
    .sort((a, b) => b.score - a.score || Number(b.item?.rating || 0) - Number(a.item?.rating || 0))
    .map(({ item }) => item);

  const recommendations = ranked.slice(0, intent.itinerary ? 5 : 3).map((item) => ({
    id: idOf(item),
    name: item?.name,
    type: typeOf(item),
    typeLabel: TYPE_LABELS[typeOf(item)] || 'dịch vụ',
    location: item?.location,
    price: priceOf(item),
    rating: Number(item?.rating || 0),
    image: Array.isArray(item?.images) ? item.images[0] : item?.imageUrl,
    href: serviceLink(item),
  }));

  if (!recommendations.length) {
    return {
      text: 'Tôi chưa tìm thấy dịch vụ khớp hoàn toàn. Bạn thử cho tôi biết rõ điểm đến, ngân sách hoặc loại dịch vụ nhé.',
      recommendations: [],
      suggestions: ['Khách sạn Nha Trang dưới 3 triệu', 'Lịch trình Phú Quốc 3 ngày', 'Tour Đà Nẵng cho gia đình'],
      intent,
    };
  }

  const criteria = [
    intent.destination,
    intent.type && TYPE_LABELS[intent.type],
    intent.budget && `ngân sách ${formatMoney(intent.budget)}`,
    intent.preferences.length && intent.preferences.join(', '),
  ].filter(Boolean).join(' • ');

  const itinerary = intent.itinerary ? buildItinerary(intent, ranked) : [];
  return {
    text: intent.itinerary
      ? `Tôi đã tạo lịch trình ${intent.days || 3} ngày${intent.destination ? ` tại ${intent.destination}` : ''} từ dữ liệu đang có trên VinTravel.`
      : `Tôi tìm được ${recommendations.length} lựa chọn phù hợp${criteria ? ` với ${criteria}` : ''}.`,
    itinerary,
    recommendations,
    suggestions: ['Lập lịch trình 3 ngày', 'Ưu tiên gần vị trí của tôi', 'Tìm lựa chọn rẻ hơn'],
    intent,
  };
}

