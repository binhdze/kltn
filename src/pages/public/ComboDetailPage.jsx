import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin, Star, Heart, Share2, Calendar, Users, Clock,
  Check, ArrowRight, ArrowLeft, Shield, Phone, Compass,
  Sparkles, Medal, Bus, Ticket as TicketIcon, Camera,
  ChevronLeft, ChevronRight, X, ThumbsUp, MessageCircle,
  Package, HelpCircle, MapPinned, Car, Wifi, Coffee,
  ChevronDown, ChevronUp, Sparkle, ShoppingCart
} from 'lucide-react';
import { Button, ChatModal } from '../../components/common';
import { activityService, providerService } from '../../services/api';
import { reviewService } from '../../services/reviewService';
import { useSelector } from 'react-redux';
import { formatPrice } from '../../utils/format';
import { CLOUDINARY_PLACEHOLDER_URL } from '../../constants/cloudinaryPlaceholder';
import RichTextRenderer from '../../components/common/RichTextRenderer';

export default function ComboDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [combo, setCombo] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [provider, setProvider] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState(null);
  const { isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    loadComboData();
  }, [id]);

  const loadComboData = async () => {
    setIsLoading(true);
    try {
      const comboRes = await activityService.getActivityById(id);
      if (comboRes.success) setCombo(comboRes.data);

      // Load reviews from real API
      try {
        const revRes = await reviewService.getByService(id);
        setReviews(Array.isArray(revRes) ? revRes : []);
      } catch (e) {
        console.error('Load reviews error:', e);
        setReviews([]);
      }

      if (comboRes.success && comboRes.data?.partnerPublicId) {
        try {
          const provRes = await providerService.getProviderById(comboRes.data.partnerPublicId);
          if (provRes.success) setProvider(provRes.data);
        } catch (e) {
          console.error('Load provider error:', e);
        }
      }
    } catch (error) {
      console.error('Error loading combo:', error);
    }
    setIsLoading(false);
  };

  const features = [
    { icon: Package, title: 'Combo đa dạng', desc: 'Nhiều dịch vụ kết hợp trong một gói' },
    { icon: Medal, title: 'Ưu đãi đặc biệt', desc: 'Tiết kiệm hơn khi mua combo' },
    { icon: Shield, title: 'An tâm tuyệt đối', desc: 'Bảo hiểm & hỗ trợ 24/7' },
  ];

  const includes = [
    'Nhiều dịch vụ kết hợp trong một gói',
    'Hỗ trợ đặt lịch & xác nhận tự động',
    'Bảo hiểm du khách toàn diện',
    'Wifi miễn phí tại các điểm dừng',
    'Hướng dẫn viên chuyên nghiệp',
    'Hỗ trợ khách hàng 24/7',
  ];

  const notIncludes = [
    'Chi phí cá nhân phát sinh',
    'Đồ uống có cồn (nếu có)',
    'Tips cho hướng dẫn viên',
  ];

  const faq = [
    { q: 'Combo bao gồm những gì?', a: 'Combo bao gồm các dịch vụ được liệt kê chi tiết trong mục "Bao gồm". Bạn sẽ nhận được voucher cho từng dịch vụ sau khi thanh toán thành công.' },
    { q: 'Có thể sử dụng các dịch vụ vào các ngày khác nhau không?', a: 'Có. Sau khi kích hoạt combo, bạn có thể sử dụng từng dịch vụ trong vòng 30 ngày. Mỗi dịch vụ có thể đặt lịch riêng theo nhu cầu.' },
    { q: 'Có được hoàn tiền nếu không sử dụng hết?', a: 'Chính sách hoàn tiền phụ thuộc vào từng dịch vụ trong combo. Vui lòng liên hệ bộ phận hỗ trợ để được tư vấn chi tiết.' },
    { q: 'Combo có áp dụng cho trẻ em không?', a: 'Có. Một số combo có giá ưu đãi cho trẻ em. Giá trẻ em hiển thị khi bạn chọn số lượng hành khách.' },
  ];

  const handlePrevImage = () => {
    if (!combo?.images?.length) return;
    setCurrentImageIndex((i) => (i - 1 + combo.images.length) % combo.images.length);
  };

  const handleNextImage = () => {
    if (!combo?.images?.length) return;
    setCurrentImageIndex((i) => (i + 1) % combo.images.length);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6436]" />
      </div>
    );
  }

  if (!combo) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <Package className="w-16 h-16 text-gray-300 mb-4" />
        <h2 className="text-xl font-semibold text-gray-700 mb-2">Không tìm thấy combo</h2>
        <p className="text-gray-500 mb-6">Combo này không tồn tại hoặc đã bị gỡ.</p>
        <Button onClick={() => navigate('/search?type=combo')}>
          <ArrowLeft size={16} /> Quay lại tìm kiếm
        </Button>
      </div>
    );
  }

  const images = combo.images?.length ? combo.images : [CLOUDINARY_PLACEHOLDER_URL];
  const description = combo.description || combo.shortDescription || 'Combo trải nghiệm hấp dẫn với nhiều dịch vụ kết hợp.';
  const discountPercent = combo.discountPercent || 0;
  const finalPrice = combo.price;
  const rating = combo.rating || 0;

  return (
    <div className="bg-gray-50 min-h-screen pb-12">
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft size={20} />
            <span>Quay lại</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsLiked(!isLiked)}
              className={`p-2 rounded-lg transition-colors ${
                isLiked ? 'bg-red-50 text-red-500' : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} />
            </button>
            <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
              <Share2 size={20} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl overflow-hidden shadow-sm"
          >
            <div className="relative h-72 md:h-96 bg-gray-100">
              <img
                src={images[currentImageIndex]}
                alt={combo.name}
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
              />
              {images.length > 1 && (
                <>
                  <button
                    onClick={handlePrevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-white/90 rounded-full hover:bg-white"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    onClick={handleNextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white/90 rounded-full hover:bg-white"
                  >
                    <ChevronRight size={20} />
                  </button>
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {images.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setCurrentImageIndex(idx)}
                        className={`w-2 h-2 rounded-full transition-all ${
                          idx === currentImageIndex ? 'bg-white w-6' : 'bg-white/60'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
              <div className="absolute top-4 left-4 flex gap-2">
                <span className="px-3 py-1.5 bg-[#FF6436] text-white rounded-full text-sm font-semibold">
                  Combo
                </span>
                {discountPercent > 0 && (
                  <span className="px-3 py-1.5 bg-red-500 text-white rounded-full text-sm font-semibold">
                    -{discountPercent}%
                  </span>
                )}
              </div>
            </div>

            {images.length > 1 && (
              <div className="flex gap-2 p-3 overflow-x-auto">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentImageIndex(idx)}
                    className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 ${
                      idx === currentImageIndex ? 'border-[#FF6436]' : 'border-transparent'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`thumb-${idx}`}
                      className="w-full h-full object-cover"
                      onError={(e) => { e.currentTarget.src = CLOUDINARY_PLACEHOLDER_URL; }}
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="p-6">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{combo.name}</h1>
                  <p className="text-sm text-gray-500 mt-2 flex items-center gap-1">
                    <MapPin size={14} />
                    {combo.location || '—'}
                  </p>
                </div>
                {rating > 0 && (
                  <div className="flex items-center gap-1 px-3 py-1.5 bg-yellow-50 rounded-lg">
                    <Star size={16} className="text-yellow-500" fill="currentColor" />
                    <span className="font-semibold">{rating.toFixed(1)}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                {combo.duration && (
                  <span className="flex items-center gap-1">
                    <Clock size={14} /> {combo.duration}
                  </span>
                )}
                {combo.maxGuests && (
                  <span className="flex items-center gap-1">
                    <Users size={14} /> Tối đa {combo.maxGuests} khách
                  </span>
                )}
              </div>

              <div>
                <h2 className="font-semibold text-gray-900 mb-2">Mô tả combo</h2>
                <RichTextRenderer
                  className={`text-gray-700 leading-relaxed prose prose-sm max-w-none ${
                    !showFullDescription ? 'line-clamp-4 overflow-hidden' : ''
                  }`}
                  html={description}
                />
                {description.replace(/<[^>]*>/g, '').length > 200 && (
                  <button
                    onClick={() => setShowFullDescription(!showFullDescription)}
                    className="text-[#FF6436] text-sm font-medium mt-2"
                  >
                    {showFullDescription ? 'Thu gọn' : 'Xem thêm'}
                  </button>
                )}
              </div>
            </div>
          </motion.div>

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Sparkles size={18} className="text-[#FF6436]" />
              Điểm nổi bật
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {features.map((f, idx) => {
                const Icon = f.icon;
                return (
                  <div key={idx} className="flex items-start gap-3 p-3 bg-orange-50 rounded-xl">
                    <Icon size={20} className="text-[#FF6436] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{f.title}</p>
                      <p className="text-xs text-gray-600 mt-1">{f.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h2 className="font-semibold text-gray-900 mb-4">Combo bao gồm</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {includes.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm">
                  <Check size={16} className="text-green-500 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-700">{item}</span>
                </div>
              ))}
            </div>
            <h3 className="font-semibold text-gray-900 mt-6 mb-3">Không bao gồm</h3>
            <div className="space-y-2">
              {notIncludes.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm">
                  <X size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <span className="text-gray-600">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {combo.amenities?.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h2 className="font-semibold text-gray-900 mb-3">Tiện ích</h2>
              <div className="flex flex-wrap gap-2">
                {combo.amenities.map((a) => (
                  <span key={a} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <HelpCircle size={18} className="text-[#FF6436]" />
              Câu hỏi thường gặp
            </h2>
            <div className="space-y-2">
              {faq.map((item, idx) => (
                <div key={idx} className="border border-gray-200 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                    className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50"
                  >
                    <span className="font-medium text-gray-900">{item.q}</span>
                    {expandedFaq === idx ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </button>
                  {expandedFaq === idx && (
                    <div className="px-4 pb-4 text-sm text-gray-600">{item.a}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <MessageCircle size={18} className="text-[#FF6436]" />
              Đánh giá từ khách hàng ({reviews.length})
            </h2>
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="text-gray-500 text-center py-8">Chưa có đánh giá nào</p>
              ) : (
                reviews.map((review) => (
                  <div key={review.publicId || review.id} className="border-b border-gray-100 pb-4 last:border-0">
                    <div className="flex items-start gap-3">
                      <img
                        src={review.userAvatar || `https://i.pravatar.cc/100?img=${(Number(review.userId) || 1) + 10}`}
                        alt={review.userName || 'Khách hàng'}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-gray-900">{review.userName || 'Khách hàng'}</p>
                          <span className="text-xs text-gray-500">
                            {new Date(review.createdAt || review.date).toLocaleDateString('vi-VN')}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5 mt-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              size={12}
                              className={i < review.rating ? 'text-yellow-500' : 'text-gray-300'}
                              fill="currentColor"
                            />
                          ))}
                        </div>
                        <p className="text-sm text-gray-700 mt-2 whitespace-pre-line">{review.comment}</p>
                        {review.partnerReplyText && (
                          <div className="mt-3 bg-blue-50 border-l-4 border-blue-400 rounded-lg p-3">
                            <p className="text-xs font-bold text-blue-700 mb-1">💬 Phản hồi từ đối tác</p>
                            <p className="text-sm text-gray-700 whitespace-pre-wrap">{review.partnerReplyText}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl p-6 shadow-sm sticky top-6">
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-3xl font-bold text-[#FF6436]">{formatPrice(finalPrice)}</span>
              {discountPercent > 0 && (
                <span className="text-sm text-gray-400 line-through">
                  {formatPrice(Math.round(finalPrice / (1 - discountPercent / 100)))}
                </span>
              )}
            </div>
            <span className="text-xs text-gray-500">/ combo</span>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Số lượng combo</label>
                <div className="flex items-center border border-gray-200 rounded-xl">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 py-2 text-gray-600 hover:bg-gray-50"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                    className="flex-1 text-center border-0 focus:outline-none"
                  />
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="px-3 py-2 text-gray-600 hover:bg-gray-50"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-3 flex items-center justify-between">
                <span className="text-sm text-gray-600">Tổng cộng</span>
                <span className="text-xl font-bold text-[#FF6436]">
                  {formatPrice(finalPrice * quantity)}
                </span>
              </div>

              <Button className="w-full !bg-[#FF6436] hover:!bg-[#E85A2A]">
                <ShoppingCart size={18} /> Đặt ngay
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setIsChatOpen(true)}
              >
                <Phone size={18} /> Liên hệ tư vấn
              </Button>
            </div>

            {provider && (
              <div className="mt-6 pt-6 border-t border-gray-100">
                <p className="text-xs text-gray-500 mb-2">Đối tác cung cấp</p>
                <p className="font-semibold text-gray-900">{provider.name}</p>
                {provider.address && (
                  <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                    <MapPinned size={12} /> {provider.address}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <ChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        partner={provider}
      />
    </div>
  );
}
