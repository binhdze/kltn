import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Plus, Search, MessageSquare, X, Send, Loader2, AlertCircle,
  Clock, CheckCircle2, XCircle, ChevronLeft, Filter, Ticket,
} from 'lucide-react';
import { PageHeader, EmptyState, Skeleton, Button } from '../../components/common';
import apiClient from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const STATUS_META = {
  open: { label: 'M:i', color: 'bg-blue-100 text-blue-700', icon: Ticket },
  in_progress: { label: 'Đang xử lý', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  waiting_for_user: { label: 'Chờ bạn phản hồi', color: 'bg-purple-100 text-purple-700', icon: MessageSquare },
  resolved: { label: 'Đã giải quyết', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  closed: { label: 'Đã đóng', color: 'bg-[var(--color-neutral-100)] text-[var(--color-text-secondary)]', icon: XCircle },
};

const CATEGORIES = [
  { value: 'partner', label: 'Tài khoản đối tác' },
  { value: 'payment', label: 'Thanh toán / Rút tiền' },
  { value: 'booking', label: 'Đơn đặt' },
  { value: 'service', label: 'Dịch vụ' },
  { value: 'other', label: 'Khác' },
];

const fmtDateTime = (iso) => {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch { return ''; }
};

/**
 * Partner Support — same UX as User Support but:
 * - List via /support/tickets/me (backend tự nhận diện partner hiện tại)
 * - Detail via /support/tickets/{id} (shared ownership check)
 * - Reply via /support/tickets/{id}/reply
 * - Create via /support/tickets (sender_type tự detect = partner)
 */
async function call(promise) {
  try {
    const res = await promise;
    if (res?.data?.success === false) {
      return { success: false, error: res.data.message || res.data.error || 'Lỗi' };
    }
    return { success: true, data: res.data?.data ?? res.data };
  } catch (e) {
    const status = e?.response?.status;
    const msg = e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Lỗi';
    return { success: false, error: msg, status };
  }
}

export default function PartnerSupport() {
  const dispatch = useDispatch();
  const [tickets, setTickets] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [activeId, setActiveId] = useState(null);
  const [activeTicket, setActiveTicket] = useState(null);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [listError, setListError] = useState(null);

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ subject: '', category: 'partner', body: '' });
  const [creating, setCreating] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const loadList = async () => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const res = await call(apiClient.get('/support/tickets/me'));
      if (res.success && res.data) {
        const items = Array.isArray(res.data) ? res.data : (res.data.items || []);
        setTickets(items);
      } else {
        setTickets([]);
      }
    } catch {
      setListError('Không thể tải danh sách phiếu hỗ trợ');
    } finally {
      setIsLoadingList(false);
    }
  };

  useEffect(() => { loadList(); }, []);
  useEffect(() => {
    const id = setInterval(loadList, 30000);
    return () => clearInterval(id);
  }, []);

  const loadDetail = async (publicId) => {
    setIsLoadingDetail(true);
    try {
      const res = await call(apiClient.get(`/support/tickets/${publicId}`));
      if (res.success && res.data) {
        setActiveTicket(res.data);
      } else {
        setActiveTicket(null);
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Không thể tải chi tiết phiếu' }));
    } finally {
      setIsLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (activeId) loadDetail(activeId);
    else setActiveTicket(null);
  }, [activeId]);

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
    return list;
  }, [tickets, statusFilter, searchTerm]);

  const handleCreate = async (e) => {
    e?.preventDefault();
    if (!createForm.subject.trim()) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng nhập tiêu đề' }));
      return;
    }
    if (!createForm.body.trim()) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng nhập n"i dung' }));
      return;
    }
    setCreating(true);
    try {
      const res = await call(apiClient.post('/support/tickets', createForm));
      if (res.success && res.data) {
        const newTicket = res.data;
        dispatch(showToast({ type: 'success', message: 'Đã tạo phiếu hỗ trợ' }));
        setShowCreate(false);
        setCreateForm({ subject: '', category: 'partner', body: '' });
        await loadList();
        setActiveId(newTicket.ticket?.publicId || newTicket.publicId);
      } else {
        dispatch(showToast({ type: 'error', message: res.error || 'Tạo phiếu thất bại' }));
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Tạo phiếu thất bại' }));
    } finally {
      setCreating(false);
    }
  };

  const handleReply = async (e) => {
    e?.preventDefault();
    const text = replyText.trim();
    if (!text || !activeTicket) return;
    setSending(true);
    try {
      const res = await call(apiClient.post(`/support/tickets/${activeTicket.ticket.publicId}/reply`, { body: text }));
      if (res.success && res.data) {
        setActiveTicket(res.data);
        setReplyText('');
        loadList();
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Gửi phản hồi thất bại' }));
    } finally {
      setSending(false);
    }
  };

  const messages = activeTicket?.messages || [];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Hỗ trợ đối tác"
        subtitle={`${tickets.length} phiếu hỗ trợ`}
        actions={
          <Button onClick={() => setShowCreate(true)}>
            <Plus size={16} className="mr-1.5" /> Tạo phiếu m:i
          </Button>
        }
      />

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden h-[calc(100vh-220px)] flex">
        <div className={`w-full md:w-96 border-r flex flex-col ${activeId ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-3 border-b space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-disabled)]" size={16} />
              <input
                type="text"
                placeholder="Tìm theo tiêu đề / mã phiếu..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-600)]/20"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <Filter size={14} className="text-[var(--color-text-disabled)] shrink-0" />
              {[
                { v: 'all', l: 'Tất cả' },
                { v: 'open', l: 'M:i' },
                { v: 'in_progress', l: 'Đang xử lý' },
                { v: 'waiting_for_user', l: 'Chờ bạn' },
                { v: 'resolved', l: 'Đã giải quyết' },
                { v: 'closed', l: 'Đã đóng' },
              ].map((s) => (
                <button
                  key={s.v}
                  onClick={() => setStatusFilter(s.v)}
                  className={`px-2.5 py-1 text-xs rounded-full whitespace-nowrap transition-colors ${
                    statusFilter === s.v
                      ? 'bg-[var(--color-accent-600)] text-white'
                      : 'bg-[var(--color-neutral-100)] text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-200)]'
                  }`}
                >
                  {s.l}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoadingList ? (
              <div className="p-4 space-y-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton width="70%" height={14} />
                    <Skeleton width="40%" height={12} />
                  </div>
                ))}
              </div>
            ) : listError ? (
              <div className="p-6 text-center">
                <AlertCircle size={32} className="mx-auto mb-2 text-red-400" />
                <p className="text-sm text-red-600">{listError}</p>
                <button onClick={loadList} className="mt-3 text-sm text-[var(--color-accent-600)] hover:underline">Thử lại</button>
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title={tickets.length === 0 ? 'Chưa có phiếu hỗ trợ' : 'Không tìm thấy phiếu'}
                description={tickets.length === 0 ? 'Bấm "Tạo phiếu mới" để liên hệ admin.' : 'Thử bỏ bộ lọc hoặc đổi từ khóa.'}
              />
            ) : (
              filtered.map((t) => {
                const meta = STATUS_META[t.status] || STATUS_META.open;
                const Icon = meta.icon;
                const isActive = activeId === t.publicId;
                return (
                  <div
                    key={t.publicId}
                    onClick={() => setActiveId(t.publicId)}
                    className={`p-3 border-b cursor-pointer hover:bg-[var(--color-neutral-50)] transition-colors ${isActive ? 'bg-[#FFF0EB]' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="font-medium text-sm text-[var(--color-text-primary)] truncate">{t.subject}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full shrink-0 ${meta.color}`}>{meta.label}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-text-tertiary)]">
                      <span className="font-mono">{t.ticketCode}</span>
                      <span className="flex items-center gap-1"><Icon size={11} />{fmtDateTime(t.updatedAt || t.createdAt)}</span>
                    </div>
                    {t.lastMessage && (
                      <p className="text-xs text-[var(--color-text-disabled)] mt-1 truncate">
                        {t.lastMessage.senderType === 'admin' ? 'Admin: ' : 'Bạn: '}
                        {t.lastMessage.body}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className={`flex-1 flex flex-col ${activeId ? 'flex' : 'hidden md:flex'}`}>
          {!activeId ? (
            <div className="hidden md:flex flex-1 items-center justify-center text-[var(--color-text-disabled)]">
              <div className="text-center">
                <MessageSquare size={48} className="mx-auto mb-4 opacity-30" />
                <p>Chọn phiếu hỗ trợ hoặc tạo mới</p>
              </div>
            </div>
          ) : isLoadingDetail ? (
            <div className="flex-1 flex items-center justify-center"><Loader2 className="animate-spin text-[var(--color-accent-600)]" size={32} /></div>
          ) : !activeTicket ? (
            <div className="flex-1 flex items-center justify-center text-[var(--color-text-disabled)]">Không tìm thấy phiếu</div>
          ) : (
            <>
              <div className="px-5 py-3 border-b bg-white">
                <div className="flex items-center gap-3">
                  <button onClick={() => setActiveId(null)} className="md:hidden p-2 hover:bg-[var(--color-neutral-100)] rounded-lg">
                    <ChevronLeft size={18} />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-[var(--color-text-tertiary)]">{activeTicket.ticket.ticketCode}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                        (STATUS_META[activeTicket.ticket.status] || STATUS_META.open).color
                      }`}>
                        {(STATUS_META[activeTicket.ticket.status] || STATUS_META.open).label}
                      </span>
                    </div>
                    <h2 className="font-semibold text-[var(--color-text-primary)] truncate">{activeTicket.ticket.subject}</h2>
                    <p className="text-xs text-[var(--color-text-tertiary)] mt-0.5">
                      Mx lúc {fmtDateTime(activeTicket.ticket.createdAt)}
                      {activeTicket.ticket.category && ` · ${CATEGORIES.find((c) => c.value === activeTicket.ticket.category)?.label || activeTicket.ticket.category}`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[var(--color-neutral-50)]">
                {messages.length === 0 ? (
                  <p className="text-center text-[var(--color-text-disabled)] text-sm py-8">Chưa có tin nhắn</p>
                ) : (
                  messages.map((msg) => {
                    const isAdmin = msg.senderType === 'admin';
                    const isMe = msg.senderType === 'partner';
                    return (
                      <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] px-4 py-2.5 rounded-2xl ${
                            isAdmin
                              ? 'bg-white border border-orange-200 text-[var(--color-text-primary)] rounded-bl-sm'
                              : isMe
                              ? 'bg-[var(--color-accent-600)] text-white rounded-br-sm'
                              : 'bg-white text-[var(--color-text-primary)] rounded-bl-sm border border-gray-200'
                          }`}
                        >
                          {isAdmin && (
                            <p className="text-[10px] font-semibold text-orange-600 mb-1">Hỗ trợ viên</p>
                          )}
                          <p className="text-sm whitespace-pre-wrap break-words">{msg.body}</p>
                          <p className={`text-[10px] mt-1 ${isMe ? 'text-white/70' : 'text-[var(--color-text-disabled)]'}`}>{fmtDateTime(msg.createdAt)}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {activeTicket.ticket.status !== 'closed' ? (
                <form onSubmit={handleReply} className="p-3 border-t bg-white flex gap-2 items-end">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Nhập phản hồi..."
                    rows={2}
                    className="flex-1 px-3 py-2 text-sm border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-600)]/20 resize-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleReply(e);
                      }
                    }}
                  />
                  <Button
                    type="submit"
                    disabled={!replyText.trim() || sending}
                    isLoading={sending}
                    className="shrink-0 !bg-[var(--color-accent-600)]"
                  >
                    <Send size={16} />
                  </Button>
                </form>
              ) : (
                <div className="p-4 border-t bg-[var(--color-neutral-50)] text-center text-sm text-[var(--color-text-tertiary)]">
                  Phiếu đã đóng.
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full"
          >
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="text-lg font-semibold">Tạo phiếu hỗ trợ</h3>
              <button onClick={() => setShowCreate(false)} className="p-2 hover:bg-[var(--color-neutral-100)] rounded-lg">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1.5">Loại vấn đề</label>
                <select
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-600)]/20"
                >
                  {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1.5">Tiêu đề <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={createForm.subject}
                  onChange={(e) => setCreateForm({ ...createForm, subject: e.target.value })}
                  placeholder="VD: Yêu cầu rút tiền chưa được duyệt"
                  maxLength={200}
                  className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-600)]/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1.5">N"i dung <span className="text-red-500">*</span></label>
                <textarea
                  value={createForm.body}
                  onChange={(e) => setCreateForm({ ...createForm, body: e.target.value })}
                  placeholder="Mô tả chi tiết..."
                  rows={5}
                  maxLength={5000}
                  className="w-full px-3 py-2 border border-[var(--color-border-default)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-accent-600)]/20 resize-none"
                />
                <p className="text-xs text-[var(--color-text-disabled)] mt-1 text-right">{createForm.body.length}/5000</p>
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowCreate(false)} className="flex-1">Hủy</Button>
                <Button type="submit" disabled={creating} isLoading={creating} className="flex-1 !bg-[var(--color-accent-600)]">Gửi phiếu</Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
