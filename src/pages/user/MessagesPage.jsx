import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle, Send, Loader2, ChevronLeft, Search, Inbox,
  Sparkles, Building2, ArrowLeft,
} from 'lucide-react';
import { chatService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const fmtTime = (iso) => {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    if (isToday) return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  } catch { return ''; }
};

const fmtFull = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
    });
  } catch { return ''; }
};

const normalizeConv = (c) => ({
  id: c.publicId,
  partnerName: c.partnerName || c.partnerCompanyName || 'Đối tác',
  partnerAvatar: c.partnerAvatar || c.partnerLogoUrl || null,
  lastMsg: c.lastMessage?.body || c.lastMessageBody || '',
  time: c.lastMessageAt || c.updatedAt,
  unread: c.userUnread || c.unread || 0,
});

const normalizeMsg = (m) => ({
  id: m.publicId || m.id,
  from: m.senderRole === 'user' ? 'user' : 'partner',
  text: m.body || '',
  senderName: m.senderName || (m.senderRole === 'user' ? 'Bạn' : 'Đối tác'),
  time: m.createdAt,
});

export default function MessagesPage() {
  const dispatch = useDispatch();
  const { conversationId } = useParams();
  const [items, setItems] = useState([]);
  const [activeId, setActiveId] = useState('');
  const [convDetail, setConvDetail] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const scrollRef = useRef(null);
  const messagesEndRef = useRef(null);
  const pollRef = useRef(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const r = await chatService.listConversations({ page: 0, size: 100 });
      const list = (r?.items || r?.content || (Array.isArray(r) ? r : [])).map(normalizeConv);
      setItems(list);
    } catch (e) {
      setError(e.normalized?.message || e.message || 'Không tải được hộp thư');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { setActiveId(conversationId || ''); }, [conversationId]);

  const loadConversation = useCallback(async (convId) => {
    try {
      const c = await chatService.getConversation(convId);
      setConvDetail(normalizeConv(c));
    } catch { /* silent */ }
  }, []);

  const loadMessages = useCallback(async (convId) => {
    try {
      const r = await chatService.listMessages(convId, { page: 0, size: 200 });
      setMessages((r?.items || r?.content || (Array.isArray(r) ? r : [])).map(normalizeMsg));
      chatService.markRead(convId).catch(() => {});
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      setConvDetail(null);
      return undefined;
    }
    setMessages([]);
    setConvDetail(null);
    loadConversation(activeId);
    setLoadingDetail(true);
    loadMessages(activeId).finally(() => setLoadingDetail(false));
    pollRef.current = setInterval(() => {
      loadMessages(activeId);
      loadList();
    }, 5000);
    return () => clearInterval(pollRef.current);
  }, [activeId, loadMessages, loadConversation, loadList]);

  // Auto-scroll xuống cuối khi có tin nhắn mới
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, activeId]);

  const send = async (event) => {
    event?.preventDefault();
    const t = text.trim();
    if (!t || !activeId || sending) return;
    setSending(true);
    const optimistic = {
      id: `tmp-${Date.now()}`,
      from: 'user',
      text: t,
      senderName: 'Bạn',
      time: new Date().toISOString(),
      pending: true,
    };
    setMessages((prev) => [...prev, optimistic]);
    setText('');
    try {
      await chatService.sendMessage(activeId, { body: t });
      await loadMessages(activeId);
      loadList();
    } catch (e) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setText(t);
      dispatch(showToast({ type: 'error', message: 'Gửi tin nhắn thất bại' }));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(e);
    }
  };

  const filtered = items.filter((it) =>
    !searchTerm || (it.partnerName || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeConv = items.find((i) => i.id === activeId) || convDetail;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-8">
      {/* Header */}
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-sm">
              <Sparkles size={18} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Tin nhắn</h1>
          </div>
          <p className="text-sm text-gray-500">
            Trò chuyện trực tiếp với đối tác dịch vụ · phản hồi nhanh trong vài phút
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/60 border border-gray-200/70 overflow-hidden h-[calc(100vh-260px)] min-h-[560px] flex">
        {/* Conversation list */}
        <aside className={`w-full md:w-[320px] shrink-0 border-r border-gray-100 flex flex-col bg-gradient-to-b from-white to-gray-50/40 ${activeId ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-3 border-b border-gray-100 bg-white">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
              <input
                type="text"
                placeholder="Tìm đối tác..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:border-blue-200 focus:ring-2 focus:ring-blue-500/10 outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-4 space-y-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 p-2">
                    <div className="w-11 h-11 rounded-full bg-gray-100 animate-pulse" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 bg-gray-100 rounded animate-pulse w-2/3" />
                      <div className="h-2 bg-gray-100 rounded animate-pulse w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="p-6 text-center text-sm text-red-600">{error}</div>
            ) : filtered.length === 0 ? (
              <div className="p-10 text-center">
                <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
                  <Inbox size={24} className="text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-700">
                  {items.length === 0 ? 'Chưa có hội thoại' : 'Không tìm thấy'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Vào trang dịch vụ và nhắn tin với đối tác để bắt đầu
                </p>
              </div>
            ) : (
              <ul>
                {filtered.map((item) => {
                  const isCurrent = activeId === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        onClick={() => setActiveId(item.id)}
                        className={`w-full text-left px-3 py-3 border-b border-gray-100/70 hover:bg-gray-50 transition-colors relative ${isCurrent ? 'bg-blue-50/60' : ''}`}
                      >
                        {isCurrent && <span className="absolute left-0 top-2 bottom-2 w-1 bg-blue-600 rounded-r-full" />}
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                            {item.partnerAvatar ? (
                              <img src={item.partnerAvatar} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <Building2 size={18} />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <p className={`font-semibold truncate text-sm ${isCurrent ? 'text-blue-900' : 'text-gray-900'}`}>
                                {item.partnerName}
                              </p>
                              <span className="text-[10px] text-gray-400 shrink-0">{fmtTime(item.time)}</span>
                            </div>
                            <p className="text-xs text-gray-500 truncate">{item.lastMsg || 'Chưa có tin nhắn'}</p>
                          </div>
                          {item.unread > 0 && (
                            <span className="bg-blue-600 text-white text-[10px] min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center font-bold shrink-0">
                              {item.unread > 9 ? '9+' : item.unread}
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Chat area */}
        <main className={`flex-1 flex flex-col bg-white ${activeId ? 'flex' : 'hidden md:flex'}`}>
          {!activeId ? (
            <div className="hidden md:flex flex-1 items-center justify-center bg-gradient-to-br from-gray-50 to-white">
              <div className="text-center max-w-sm px-6">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-100 to-cyan-100 flex items-center justify-center mx-auto mb-5">
                  <MessageCircle size={32} className="text-blue-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">Bắt đầu trò chuyện</h3>
                <p className="text-sm text-gray-500">Chọn một hội thoại để xem tin nhắn với đối tác.</p>
              </div>
            </div>
          ) : (
            <>
              {/* Header */}
              <header className="px-5 py-3 border-b border-gray-100 bg-white flex items-center gap-3">
                <button
                  onClick={() => setActiveId('')}
                  className="md:hidden p-2 -ml-2 hover:bg-gray-100 rounded-lg"
                  aria-label="Quay lại"
                >
                  <ArrowLeft size={18} />
                </button>
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 text-white flex items-center justify-center overflow-hidden shrink-0">
                  {activeConv?.partnerAvatar ? (
                    <img src={activeConv.partnerAvatar} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Building2 size={16} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 text-sm truncate">{activeConv?.partnerName || 'Đối tác'}</p>
                  <p className="text-[11px] text-emerald-600 inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                    đang hoạt động
                  </p>
                </div>
              </header>

              {/* Messages */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gradient-to-b from-gray-50/30 to-white">
                {loadingDetail && messages.length === 0 ? (
                  <div className="flex justify-center py-12"><Loader2 className="animate-spin text-blue-600" size={28} /></div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-gray-400 text-sm py-12">
                    <MessageCircle size={32} className="mx-auto mb-2 opacity-40" />
                    <p>Chưa có tin nhắn. Hãy bắt đầu cuộc trò chuyện!</p>
                  </div>
                ) : (
                  messages.map((m, idx) => {
                    const isMe = m.from === 'user';
                    const prev = messages[idx - 1];
                    const isFirstInGroup = !prev || prev.from !== m.from;
                    return (
                      <motion.div
                        key={m.id || idx}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.15 }}
                        className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`flex gap-2 max-w-[78%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                          <div className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold ${
                            isMe
                              ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white'
                              : 'bg-gradient-to-br from-cyan-500 to-blue-500 text-white'
                          } ${isFirstInGroup ? '' : 'invisible'}`}>
                            {isMe ? 'B' : 'P'}
                          </div>
                          <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                            <div
                              className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                                isMe
                                  ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-tr-md shadow-md shadow-blue-200/60'
                                  : 'bg-white border border-gray-200 text-gray-900 rounded-tl-md shadow-sm'
                              } ${m.pending ? 'opacity-60' : ''}`}
                            >
                              {m.text}
                            </div>
                            <p className="text-[10px] text-gray-400 mt-0.5 px-1">
                              {m.pending ? 'đang gửi...' : fmtTime(m.time)}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <form onSubmit={send} className="px-4 py-3 border-t border-gray-100 bg-white flex gap-2 items-end">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Nhập tin nhắn... (Enter để gửi, Shift+Enter xuống dòng)"
                  rows={1}
                  disabled={sending}
                  maxLength={5000}
                  className="flex-1 px-3.5 py-2.5 text-sm bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:border-blue-200 focus:ring-2 focus:ring-blue-500/10 outline-none transition-all resize-none max-h-32"
                  style={{ minHeight: '42px' }}
                />
                <button
                  type="submit"
                  disabled={!text.trim() || sending}
                  aria-label="Gửi tin nhắn"
                  className="shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-200/60 hover:shadow-lg hover:shadow-blue-300/60 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
              </form>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
