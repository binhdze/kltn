import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { tripService } from '../../services/tripService';
import { MessageCircle, X, Send, Sparkles, Bot, User as UserIcon, MapPin, Star, ArrowRight } from 'lucide-react';
import { askSmartTravelAssistant } from '../../services/smartTravelAssistant';

const INITIAL_MESSAGES = [
  {
    id: 1,
    role: 'bot',
    text: 'Xin chào! 👋 Tôi là trợ lý du lịch thông minh của VinTravel. Hãy cho tôi biết điểm đến, ngân sách hoặc số ngày — tôi sẽ tìm dịch vụ thật và lên lịch trình cho bạn.',
    time: 'Vừa xong',
  },
];

const QUICK_REPLIES = [
  'Lịch trình Phú Quốc 3 ngày',
  'Khách sạn Nha Trang dưới 3 triệu',
  'Tour Đà Nẵng cho gia đình',
  'Hỗ trợ thanh toán',
];

const formatMoney = (value) => `${new Intl.NumberFormat('vi-VN').format(Number(value || 0))}đ`;

export default function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [showTooltip, setShowTooltip] = useState(true);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const [savedTrips, setSavedTrips] = useState({});
  const [savingTrip, setSavingTrip] = useState(null);
  const [tripError, setTripError] = useState(null);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setShowTooltip(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen) setShowTooltip(false);
  }, [isOpen]);

  async function saveTrip(message) {
    if (savingTrip) return;
    setSavingTrip(message.id);
    setTripError(null);
    try {
      const result = await tripService.create({
        title: 'Lịch trình du lịch gợi ý',
        suggestions: message.itinerary.filter((line) => typeof line === 'string' && line.trim()).slice(0, 21).map((line) => line.trim().slice(0, 650)),
        serviceIds: (message.recommendations || []).map((item) => item.publicId || item.id)
          .filter((id) => typeof id === 'string' && id.length === 36).slice(0, 10),
      });
      setSavedTrips((current) => ({ ...current, [message.id]: result.publicId }));
    } catch (err) {
      setTripError({ id: message.id, message: err?.normalized?.message || 'Không lưu được lịch trình.' });
    } finally {
      setSavingTrip(null);
    }
  }

  const handleSend = async (text = input, visibleText = text) => {
    if (!text.trim()) return;
    const userMsg = {
      id: Date.now(),
      role: 'user',
      text: visibleText,
      contextText: text,
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const history = messages.slice(-10).map((message) => ({
        role: message.role === 'bot' ? 'assistant' : 'user',
        content: message.contextText || message.text,
      }));
      const reply = await askSmartTravelAssistant(text, history);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'bot',
          ...reply,
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'bot',
          text: error?.message || 'Tôi chưa thể tải dữ liệu lúc này. Bạn thử lại sau ít phút nhé.',
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          suggestions: ['Lịch trình Phú Quốc 3 ngày', 'Hỗ trợ thanh toán'],
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-[9999] flex flex-col items-end gap-3">
      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="w-[calc(100vw-24px)] sm:w-[390px] h-[min(620px,calc(100vh-90px))] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-gray-100"
            style={{ maxHeight: 'calc(100vh - 100px)' }}
          >
            {/* Header */}
            <div className="relative bg-gradient-to-r from-[#0A68FF] via-blue-600 to-[#0052CC] p-4 text-white">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-11 h-11 bg-white/20 backdrop-blur rounded-full flex items-center justify-center">
                    <Bot size={22} />
                  </div>
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-white"></span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-1">
                    <h3 className="font-semibold">VinTravel Smart Assistant</h3>
                    <Sparkles size={14} className="text-yellow-300" />
                  </div>
                  <p className="text-xs text-white/80">Đang hoạt động</p>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-white/20 rounded-full transition-colors"
                  aria-label="Đóng"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-gray-50 to-white">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      msg.role === 'user' ? 'bg-gradient-to-br from-[#FF6B35] to-orange-500' : 'bg-gradient-to-br from-[#0A68FF] to-blue-600'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <UserIcon size={16} className="text-white" />
                    ) : (
                      <Bot size={16} className="text-white" />
                    )}
                  </div>
                  <div className={`max-w-[82%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-r from-[#0A68FF] to-blue-600 text-white rounded-tr-md'
                          : 'bg-white text-gray-800 shadow-sm border border-gray-100 rounded-tl-md'
                      }`}
                    >
                      {msg.text}
                    </div>
                    {Array.isArray(msg.itinerary) && msg.itinerary.length > 0 && (
                      <div className="mt-2 w-full rounded-2xl border border-blue-100 bg-blue-50 p-3 text-xs text-gray-700">
                        <p className="mb-2 font-semibold text-blue-700">Lịch trình gợi ý</p>
                        <ol className="space-y-2">
                          {msg.itinerary.map((line) => <li key={line}>{line}</li>)}
                        </ol>
                        {savedTrips[msg.id] ? (
                          <Link to={'/trips/' + savedTrips[msg.id]} onClick={() => setIsOpen(false)} className="mt-3 inline-block font-semibold text-blue-700 underline">Mở lịch trình đã lưu</Link>
                        ) : isAuthenticated ? (
                          <button type="button" disabled={savingTrip !== null} onClick={() => saveTrip(msg)} className="mt-3 rounded-lg bg-blue-700 px-3 py-2 font-semibold text-white disabled:opacity-60">
                            {savingTrip === msg.id ? 'Đang lưu…' : 'Lưu vào lịch trình'}
                          </button>
                        ) : <Link to="/login" className="mt-3 inline-block font-semibold text-blue-700 underline" onClick={() => setIsOpen(false)}>Đăng nhập để lưu</Link>}
                        {tripError?.id === msg.id && <p role="alert" className="mt-2 text-red-700">{tripError.message}</p>}
                      </div>
                    )}
                    {Array.isArray(msg.recommendations) && msg.recommendations.length > 0 && (
                      <div className="mt-2 w-full space-y-2">
                        {msg.recommendations.map((item) => (
                          <div
                            key={`${item.type}-${item.id}`}
                            className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                          >
                            <Link to={item.href} onClick={() => setIsOpen(false)}>
                              {item.image && <img src={item.image} alt={item.name} className="h-24 w-full object-cover" />}
                            </Link>
                            <div className="p-3">
                              <div className="flex items-start justify-between gap-2">
                                <Link to={item.href} onClick={() => setIsOpen(false)} className="line-clamp-2 text-xs font-semibold text-gray-900 hover:text-blue-600">{item.name}</Link>
                                {item.rating > 0 && <span className="flex shrink-0 items-center gap-0.5 text-[10px] text-amber-600"><Star size={11} fill="currentColor" />{item.rating.toFixed(1)}</span>}
                              </div>
                              <p className="mt-1 flex items-center gap-1 text-[10px] text-gray-500"><MapPin size={11} />{item.location || 'Việt Nam'}</p>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#FF6B35]">{formatMoney(item.price)}</span>
                                <button
                                  type="button"
                                  onClick={() => handleSend(
                                    `[CHỌN_DỊCH_VỤ:${item.id}] Tôi chọn ${item.name}`,
                                    `Tôi chọn ${item.name}`,
                                  )}
                                  className="flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-1.5 text-[10px] font-semibold text-white hover:bg-blue-700"
                                >
                                  {item.type === 'hotel' ? 'Chọn khách sạn này' : 'Chọn dịch vụ này'} <ArrowRight size={11} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {msg.action && (
                      <Link
                        to={msg.action.href}
                        onClick={() => setIsOpen(false)}
                        className="mt-2 inline-flex items-center gap-1 rounded-full bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        {msg.action.label}<ArrowRight size={12} />
                      </Link>
                    )}
                    {msg.bookingDraft && (
                      <div className="mt-2 w-full rounded-2xl border border-orange-200 bg-orange-50 p-3">
                        <p className="text-xs font-bold text-gray-900">Xác nhận đặt chỗ</p>
                        <p className="mt-1 text-[11px] text-gray-600">{msg.bookingDraft.serviceName}</p>
                        <p className="mt-1 text-[10px] text-gray-500">
                          {msg.bookingDraft.checkIn && msg.bookingDraft.checkOut
                            ? `${msg.bookingDraft.checkIn} → ${msg.bookingDraft.checkOut}`
                            : msg.bookingDraft.serviceDate || 'Chọn ngày ở bước tiếp theo'} · {msg.bookingDraft.guests || 1} khách
                        </p>
                        <Link
                          to={`/checkout?serviceId=${encodeURIComponent(msg.bookingDraft.servicePublicId)}${msg.bookingDraft.checkIn ? `&checkIn=${encodeURIComponent(msg.bookingDraft.checkIn)}` : ''}${msg.bookingDraft.checkOut ? `&checkOut=${encodeURIComponent(msg.bookingDraft.checkOut)}` : ''}${msg.bookingDraft.serviceDate ? `&serviceDate=${encodeURIComponent(msg.bookingDraft.serviceDate)}` : ''}&guests=${encodeURIComponent(msg.bookingDraft.guests || 1)}`}
                          onClick={() => setIsOpen(false)}
                          className="mt-2 inline-flex items-center gap-1 rounded-full bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                        >
                          Kiểm tra và xác nhận đặt chỗ <ArrowRight size={12} />
                        </Link>
                        <p className="mt-2 text-[9px] text-gray-500">AI chưa tạo đơn hoặc thanh toán cho đến khi bạn xác nhận.</p>
                      </div>
                    )}
                    {Array.isArray(msg.suggestions) && msg.suggestions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.suggestions.map((suggestion) => (
                          <button key={suggestion} onClick={() => handleSend(suggestion)} className="rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[10px] font-medium text-blue-600 hover:bg-blue-50">
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    )}
                    <span className="text-[10px] text-gray-400 mt-1 px-1">{msg.time}</span>
                  </div>
                </motion.div>
              ))}

              {/* Quick Replies (only at start) */}
              {messages.length === 1 && (
                <div className="flex flex-wrap gap-2 pl-10">
                  {QUICK_REPLIES.map((reply) => (
                    <button
                      key={reply}
                      onClick={() => handleSend(reply)}
                      className="px-3 py-1.5 bg-white border border-[#0A68FF]/30 text-[#0A68FF] rounded-full text-xs font-medium hover:bg-[#0A68FF] hover:text-white transition-all"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              )}

              {/* Typing indicator */}
              {isTyping && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0A68FF] to-blue-600 flex items-center justify-center">
                    <Bot size={16} className="text-white" />
                  </div>
                  <div className="bg-white border border-gray-100 px-4 py-3 rounded-2xl rounded-tl-md shadow-sm">
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          className="w-2 h-2 bg-gray-400 rounded-full"
                          animate={{ y: [0, -4, 0] }}
                          transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-gray-100 bg-white">
              <div className="flex items-center gap-2 bg-gray-100 rounded-full pr-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Nhập tin nhắn..."
                  className="flex-1 bg-transparent px-4 py-2.5 text-sm focus:outline-none placeholder:text-gray-400"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim()}
                  aria-label="Gửi tin nhắn"
                  className="p-2 bg-gradient-to-r from-[#0A68FF] to-blue-600 text-white rounded-full disabled:opacity-40 hover:shadow-lg transition-all"
                >
                  <Send size={16} />
                </button>
              </div>
              <p className="text-[10px] text-gray-400 text-center mt-2">
                Phân tích từ dữ liệu dịch vụ đang có trên VinTravel
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tooltip + Button */}
      <div className="relative flex items-end gap-3">
        <AnimatePresence>
          {showTooltip && !isOpen && (
            <motion.div
              initial={{ opacity: 0, x: 10, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 10, scale: 0.9 }}
              className="relative bg-white rounded-2xl shadow-xl px-4 py-3 max-w-[220px] border border-gray-100"
            >
              <button
                onClick={() => setShowTooltip(false)}
                className="absolute -top-1 -right-1 w-5 h-5 bg-gray-200 hover:bg-gray-300 rounded-full flex items-center justify-center"
                aria-label="Đóng"
              >
                <X size={12} />
              </button>
              <div className="flex items-start gap-2">
                <Sparkles size={16} className="text-[#FF6B35] flex-shrink-0 mt-0.5" />
                <p className="text-sm text-gray-700 font-medium leading-snug">
                  Tôi có thể tìm dịch vụ và lên lịch trình cho bạn ✨
                </p>
              </div>
              {/* Arrow */}
              <div className="absolute right-[-6px] bottom-6 w-3 h-3 bg-white border-r border-t border-gray-100 transform rotate-45"></div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Round Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsOpen(!isOpen)}
          className="relative w-16 h-16 bg-gradient-to-br from-[#0A68FF] via-blue-600 to-[#0052CC] rounded-full shadow-2xl shadow-blue-500/40 flex items-center justify-center text-white"
          aria-label="Mở chat AI"
        >
          {/* Pulse ring */}
          {!isOpen && (
            <>
              <span className="absolute inset-0 rounded-full bg-[#0A68FF] opacity-30 animate-ping"></span>
              <span className="absolute inset-0 rounded-full bg-[#0A68FF] opacity-20 animate-pulse"></span>
            </>
          )}
          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.div
                key="close"
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <X size={28} />
              </motion.div>
            ) : (
              <motion.div
                key="open"
                initial={{ rotate: 90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -90, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="relative"
              >
                <MessageCircle size={28} />
                <Sparkles size={12} className="absolute -top-1 -right-1 text-yellow-300" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  );
}
