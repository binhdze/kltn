import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Search, MessageSquare, X, Send, Loader2, AlertCircle,
  Clock, CheckCircle2, XCircle, ChevronLeft, Filter, Ticket,
  Sparkles, Inbox, ArrowLeft, Paperclip, Hash,
} from 'lucide-react';
import { EmptyState, Skeleton, Button } from '../../components/common';
import { supportService } from '../../services/supportService';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const STATUS_META = {
  open: { label: 'Mới', color: 'bg-blue-100 text-blue-700', ring: 'ring-blue-200', icon: Ticket },
  in_progress: { label: 'Đang xử lý', color: 'bg-amber-100 text-amber-700', ring: 'ring-amber-200', icon: Clock },
  waiting_for_user: { label: 'Chờ bạn phản hồi', color: 'bg-purple-100 text-purple-700', ring: 'ring-purple-200', icon: MessageSquare },
  resolved: { label: 'Đã giải quyết', color: 'bg-emerald-100 text-emerald-700', ring: 'ring-emerald-200', icon: CheckCircle2 },
  closed: { label: 'Đã đóng', color: 'bg-gray-100 text-gray-600', ring: 'ring-gray-200', icon: XCircle },
};

const CATEGORIES = [
  { value: 'booking', label: 'Đơn đặt dịch vụ' },
  { value: 'payment', label: 'Thanh toán' },
  { value: 'refund', label: 'Hoàn tiền' },
  { value: 'account', label: 'Tài khoản' },
  { value: 'other', label: 'Khác' },
];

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
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch { return ''; }
};

// Normalize cả list & detail về cùng schema
const normalizeTicket = (raw) => {
  const t = raw?.ticket || raw;
  return {
    publicId: t?.publicId || t?.public_id || raw?.publicId,
    ticketCode: raw?.ticketCode || raw?.ticket_code || t?.ticketCode,
    subject: t?.subject || '(Không có tiêu đề)',
    category: t?.category || raw?.category,
    priority: t?.priority || 'normal',
    status: t?.status || 'open',
    createdAt: t?.createdAt || t?.created_at,
    updatedAt: t?.updatedAt || t?.updated_at,
    senderName: t?.senderName || t?.sender_name,
    senderAvatar: t?.senderAvatar || t?.sender_avatar,
    senderEmail: t?.senderEmail || t?.sender_email,
    lastMessagePreview: raw?.lastMessagePreview || raw?.last_message_preview || (raw?.lastMessage?.body || '').slice(0, 80),
    messages: Array.isArray(raw?.messages) ? raw.messages.map((m) => ({
      id: m.publicId || m.public_id || m.id,
      body: m.body || '',
      senderType: m.senderType || m.sender_type || 'user',
      senderName: m.senderName || m.sender_name || '',
      createdAt: m.createdAt || m.created_at,
    })) : [],
  };
};

export default function UserSupport() {
  const dispatch = useDispatch();
  const { ticketId } = useParams();
  const [tickets, setTickets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeId, setActiveId] = useState(null);
  const [activeTicket, setActiveTicket] = useState(null);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [listError, setListError] = useState(null);
  const detailPollRef = useRef(null);
  const messagesEndRef = useRef(null);

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ subject: '', category: 'other', body: '' });
  const [creating, setCreating] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const loadList = useCallback(async () => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const data = await supportService.myTickets();
      const items = Array.isArray(data?.items) ? data.items : (Array.isArray(data) ? data : []);
      setTickets(items.map(normalizeTicket));
    } catch (err) {
      setListError(err.normalized?.message || err.message || 'Không thể tải danh sách phiếu hỗ trợ');
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  const loadDetail = useCallback(async (publicId) => {
    if (!publicId) return;
    setIsLoadingDetail(true);
    try {
      const data = await supportService.getTicket(publicId);
      setActiveTicket(normalizeTicket(data));
    } catch (err) {
      dispatch(showToast({ type: 'error', message: err.normalized?.message || err.message || 'Không tải được chi tiết phiếu' }));
    } finally {
      setIsLoadingDetail(false);
    }
  }, [dispatch]);

  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { setActiveId(ticketId || null); }, [ticketId]);

  useEffect(() => {
    if (!activeId) {
      setActiveTicket(null);
      return undefined;
    }
    setActiveTicket(null);
    loadDetail(activeId);
    detailPollRef.current = setInterval(() => loadDetail(activeId), 10000);
    return () => clearInterval(detailPollRef.current);
  }, [activeId, loadDetail]);

  // Auto-scroll xuống cuối mỗi khi messages thay đổi
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeTicket?.messages?.length, activeId]);

  const filtered = useMemo(() => {
    let list = tickets;
    if (statusFilter !== 'all') list = list.filter((t) => (t.status || '').toLowerCase() === statusFilter);
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      list = list.filter((t) =>
        (t.subject || '').toLowerCase().includes(q) ||
        (t.ticketCode || '').toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      const ad = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const bd = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return bd - ad;
    });
  }, [tickets, statusFilter, searchTerm]);

  const handleCreate = async (e) => {
    e?.preventDefault();
    if (!createForm.subject.trim()) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng nhập tiêu đề' }));
      return;
    }
    if (!createForm.body.trim()) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng nhập nội dung' }));
      return;
    }
    setCreating(true);
    try {
      const newTicket = await supportService.createTicket(createForm);
      dispatch(showToast({ type: 'success', message: 'Đã tạo phiếu hỗ trợ' }));
      setShowCreate(false);
      setCreateForm({ subject: '', category: 'other', body: '' });
      await loadList();
      const pid = newTicket?.publicId || newTicket?.public_id;
      if (pid) setActiveId(pid);
    } catch (err) {
      dispatch(showToast({ type: 'error', message: err.normalized?.message || err.message || 'Tạo phiếu thất bại' }));
    } finally {
      setCreating(false);
    }
  };

  const handleReply = async (e) => {
    e?.preventDefault();
    const text = replyText.trim();
    if (!text || !activeTicket) return;
    setSending(true);
    // Optimistic update
    const optimistic = { id: `tmp-${Date.now()}`, body: text, senderType: 'user', senderName: 'Bạn', createdAt: new Date().toISOString(), pending: true };
    setActiveTicket((prev) => prev ? { ...prev, messages: [...(prev.messages || []), optimistic] } : prev);
    setReplyText('');
    try {
      const data = await supportService.replyTicket(activeTicket.publicId, { body: text });
      if (data) {
        setActiveTicket(normalizeTicket(data));
        loadList();
      }
    } catch (err) {
      // rollback
      setActiveTicket((prev) => prev ? { ...prev, messages: (prev.messages || []).filter((m) => m.id !== optimistic.id) } : prev);
      setReplyText(text);
      dispatch(showToast({ type: 'error', message: err.normalized?.message || err.message || 'Gửi phản hồi thất bại' }));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleReply(e);
    }
  };

  const messages = activeTicket?.messages || [];
  const isClosed = activeTicket?.status === 'closed';

  const counts = useMemo(() => {
    const c = { all: tickets.length, open: 0, in_progress: 0, waiting_for_user: 0, resolved: 0, closed: 0 };
    tickets.forEach((t) => {
      const s = (t.status || '').toLowerCase();
      if (c[s] !== undefined) c[s] += 1;
    });
    return c;
  }, [tickets]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 md:py-8">
      {/* Header */}
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center shadow-sm">
              <Sparkles size={18} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Hỗ trợ</h1>
          </div>
          <p className="text-sm text-gray-500">
            {counts.open} phiếu đang mở · {counts.resolved} đã giải quyết · phản hồi trong vài phút
          </p>
        </div>
        <Button
          onClick={() => setShowCreate(true)}
          className="!bg-gradient-to-r !from-indigo-600 !to-blue-600 hover:!shadow-lg hover:!shadow-blue-500/30 !border-0"
        >
          <Plus size={16} className="mr-1.5" /> Tạo phiếu mới
        </Button>
      </div>

      {/* Card chứa list + detail */}
      <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/60 border border-gray-200/70 overflow-hidden h-[calc(100vh-260px)] min-h-[560px] flex">
        {/* LIST PANE */}
        <aside className={`w-full md:w-[340px] shrink-0 border-r border-gray-100 flex flex-col bg-gradient-to-b from-white to-gray-50/40 ${activeId ? 'hidden md:flex' : 'flex'}`}>
          {/* Search + Filter */}
          <div className="p-3 border-b border-gray-100 space-y-2.5 bg-white">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
              <input
                type="text"
                placeholder="Tìm theo tiêu đề hoặc mã phiếu..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:border-indigo-200 focus:ring-2 focus:ring-indigo-500/10 outline-none transition-all"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {[
                { v: 'all', l: 'Tất cả', c: counts.all },
                { v: 'open', l: 'Mới', c: counts.open },
                { v: 'in_progress', l: 'Đang xử lý', c: counts.in_progress },
                { v: 'waiting_for_user', l: 'Chờ bạn', c: counts.waiting_for_user },
                { v: 'resolved', l: 'Đã giải quyết', c: counts.resolved },
                { v: 'closed', l: 'Đã đóng', c: counts.closed },
              ].map((s) => (
                <button
                  key={s.v}
                  onClick={() => setStatusFilter(s.v)}
                  className={`px-3 py-1 text-xs rounded-full whitespace-nowrap transition-all font-medium ${
                    statusFilter === s.v
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {s.l}
                  {s.c > 0 && <span className={`ml-1.5 ${statusFilter === s.v ? 'text-indigo-100' : 'text-gray-400'}`}>{s.c}</span>}
                </button>
              ))}
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {isLoadingList ? (
              <div className="p-4 space-y-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="space-y-2 p-3">
                    <Skeleton width="70%" height={14} />
                    <Skeleton width="40%" height={12} />
                    <Skeleton width="55%" height={10} />
                  </div>
                ))}
              </div>
            ) : listError ? (
              <div className="p-6 text-center">
                <AlertCircle size={32} className="mx-auto mb-2 text-red-400" />
                <p className="text-sm text-red-600">{listError}</p>
                <button onClick={loadList} className="mt-3 text-sm text-indigo-600 hover:underline">
                  Thử lại
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-10 text-center">
                <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
                  <Inbox size={24} className="text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-700">
                  {tickets.length === 0 ? 'Chưa có phiếu hỗ trợ' : 'Không tìm thấy phiếu'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {tickets.length === 0 ? 'Bấm "Tạo phiếu mới" để gửi yêu cầu' : 'Thử bỏ bộ lọc hoặc đổi từ khóa'}
                </p>
              </div>
            ) : (
              <ul>
                {filtered.map((t) => {
                  const meta = STATUS_META[t.status] || STATUS_META.open;
                  const isCurrent = activeId === t.publicId;
                  return (
                    <li key={t.publicId}>
                      <button
                        onClick={() => setActiveId(t.publicId)}
                        className={`w-full text-left px-3 py-3 border-b border-gray-100/70 hover:bg-gray-50 transition-colors relative ${
                          isCurrent ? 'bg-indigo-50/60' : ''
                        }`}
                      >
                        {isCurrent && <span className="absolute left-0 top-2 bottom-2 w-1 bg-indigo-600 rounded-r-full" />}
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <p className={`text-sm font-semibold truncate ${isCurrent ? 'text-indigo-900' : 'text-gray-900'}`}>
                            {t.subject}
                          </p>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full shrink-0 font-medium ${meta.color}`}>
                            {meta.label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-gray-500">
                          <span className="font-mono inline-flex items-center gap-1">
                            <Hash size={10} />{(t.ticketCode || '').replace('TCK-', '')}
                          </span>
                          <span>{fmtTime(t.updatedAt || t.createdAt)}</span>
                        </div>
                        {t.lastMessagePreview && (
                          <p className="text-xs text-gray-500 mt-1.5 line-clamp-1 italic">
                            {t.lastMessagePreview}
                          </p>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* DETAIL PANE */}
        <main className={`flex-1 flex flex-col bg-white ${activeId ? 'flex' : 'hidden md:flex'}`}>
          {!activeId ? (
            <div className="hidden md:flex flex-1 items-center justify-center bg-gradient-to-br from-gray-50 to-white">
              <div className="text-center max-w-sm px-6">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-100 to-blue-100 flex items-center justify-center mx-auto mb-5">
                  <MessageSquare size={32} className="text-indigo-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">Chào bạn!</h3>
                <p className="text-sm text-gray-500">Chọn một phiếu hỗ trợ để xem chi tiết, hoặc tạo phiếu mới nếu bạn cần giúp đỡ.</p>
              </div>
            </div>
          ) : isLoadingDetail ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="animate-spin text-indigo-600" size={32} />
            </div>
          ) : !activeTicket ? (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              Không tìm thấy phiếu
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="px-5 py-3.5 border-b border-gray-100 bg-white flex items-center gap-3">
                <button
                  onClick={() => setActiveId(null)}
                  className="md:hidden p-2 -ml-2 hover:bg-gray-100 rounded-lg"
                  aria-label="Quay lại"
                >
                  <ArrowLeft size={18} />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-xs font-mono text-gray-500 inline-flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded">
                      <Hash size={10} />{(activeTicket.ticketCode || '').replace('TCK-', '')}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${(STATUS_META[activeTicket.status] || STATUS_META.open).color}`}>
                      {(STATUS_META[activeTicket.status] || STATUS_META.open).label}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                      {CATEGORIES.find((c) => c.value === activeTicket.category)?.label || activeTicket.category}
                    </span>
                  </div>
                  <h2 className="font-semibold text-gray-900 truncate text-[15px]">{activeTicket.subject}</h2>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-gradient-to-b from-gray-50/30 to-white">
                {messages.length === 0 ? (
                  <div className="text-center text-gray-400 text-sm py-12">
                    <MessageSquare size={32} className="mx-auto mb-2 opacity-40" />
                    <p>Chưa có tin nhắn</p>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const senderType = msg.senderType;
                    const isAdmin = senderType === 'admin';
                    const isMe = senderType === 'user';
                    const prev = messages[idx - 1];
                    const isFirstInGroup = !prev || prev.senderType !== senderType;
                    const avatarLetter = isAdmin ? 'H' : (isMe ? 'B' : (msg.senderName || 'U').charAt(0).toUpperCase());
                    return (
                      <motion.div
                        key={msg.id || idx}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18 }}
                        className={`flex gap-2.5 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                      >
                        <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
                          isAdmin
                            ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm shadow-blue-200'
                            : 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-orange-200'
                        } ${isFirstInGroup ? '' : 'invisible'}`}>
                          {avatarLetter}
                        </div>
                        <div className={`flex flex-col max-w-[75%] ${isMe ? 'items-end' : 'items-start'}`}>
                          {isFirstInGroup && (
                            <p className={`text-[11px] font-medium mb-1 px-1 ${isAdmin ? 'text-blue-600' : 'text-gray-600'}`}>
                              {isAdmin ? 'Hỗ trợ viên' : (msg.senderName || (isMe ? 'Bạn' : 'Khách'))}
                              <span className="text-gray-400 font-normal ml-1.5">{fmtFull(msg.createdAt)}</span>
                            </p>
                          )}
                          <div
                            className={`px-3.5 py-2 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                              isAdmin
                                ? 'bg-white border border-blue-200/80 text-gray-900 rounded-tl-md shadow-sm'
                                : isMe
                                ? 'bg-gradient-to-br from-indigo-600 to-blue-600 text-white rounded-tr-md shadow-md shadow-indigo-200/60'
                                : 'bg-gray-100 text-gray-900 rounded-tl-md'
                            } ${msg.pending ? 'opacity-70' : ''}`}
                          >
                            {msg.body}
                          </div>
                          {!isFirstInGroup && (
                            <p className="text-[10px] text-gray-400 mt-0.5 px-1">{fmtTime(msg.createdAt)}</p>
                          )}
                        </div>
                      </motion.div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Reply form */}
              {!isClosed ? (
                <form onSubmit={handleReply} className="px-4 py-3 border-t border-gray-100 bg-white flex gap-2 items-end">
                  <button
                    type="button"
                    className="p-2.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors shrink-0"
                    title="Đính kèm (sắp có)"
                    disabled
                  >
                    <Paperclip size={18} />
                  </button>
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Nhập phản hồi của bạn... (Enter để gửi, Shift+Enter xuống dòng)"
                    rows={1}
                    disabled={sending}
                    className="flex-1 px-3.5 py-2.5 text-sm bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:border-indigo-200 focus:ring-2 focus:ring-indigo-500/10 outline-none transition-all resize-none max-h-32"
                    style={{ minHeight: '42px' }}
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim() || sending}
                    className="shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-md shadow-indigo-200/60 hover:shadow-lg hover:shadow-indigo-300/60 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  </button>
                </form>
              ) : (
                <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 text-center text-sm text-gray-500">
                  <XCircle size={14} className="inline mr-1" />Phiếu đã đóng. Tạo phiếu mới nếu cần hỗ trợ thêm.
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* CREATE MODAL */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowCreate(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-blue-50">
                <div>
                  <h3 className="text-base font-semibold text-gray-900">Tạo phiếu hỗ trợ</h3>
                  <p className="text-xs text-gray-500">Đội ngũ sẽ phản hồi trong vài phút</p>
                </div>
                <button onClick={() => setShowCreate(false)} className="p-2 hover:bg-white/60 rounded-lg">
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleCreate} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1.5">Loại vấn đề</label>
                  <select
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-transparent rounded-xl text-sm focus:bg-white focus:border-indigo-200 focus:ring-2 focus:ring-indigo-500/10 outline-none transition-all"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1.5">
                    Tiêu đề <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={createForm.subject}
                    onChange={(e) => setCreateForm({ ...createForm, subject: e.target.value })}
                    placeholder="VD: Tôi chưa nhận được mã voucher"
                    maxLength={200}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-transparent rounded-xl text-sm focus:bg-white focus:border-indigo-200 focus:ring-2 focus:ring-indigo-500/10 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1.5">
                    Nội dung <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={createForm.body}
                    onChange={(e) => setCreateForm({ ...createForm, body: e.target.value })}
                    placeholder="Mô tả chi tiết vấn đề của bạn..."
                    rows={5}
                    maxLength={5000}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-transparent rounded-xl text-sm focus:bg-white focus:border-indigo-200 focus:ring-2 focus:ring-indigo-500/10 outline-none transition-all resize-none"
                  />
                  <p className="text-xs text-gray-400 mt-1 text-right">{createForm.body.length}/5000</p>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setShowCreate(false)} className="flex-1">
                    Hủy
                  </Button>
                  <Button
                    type="submit"
                    disabled={creating}
                    isLoading={creating}
                    className="flex-1 !bg-gradient-to-r !from-indigo-600 !to-blue-600 !border-0"
                  >
                    Gửi phiếu
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
