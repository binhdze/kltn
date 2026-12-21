import { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Search, Headphones, Send, RefreshCw, Filter, ChevronDown,
  User, Building2, Ticket, Clock, CheckCircle2, AlertCircle,
  MessageSquare, Eye, XCircle, Loader2,
} from 'lucide-react';
import {
  PageHeader, Button, Modal, EmptyState, StatCard, StatusBadge, ErrorState,
} from '../../components/common';
import { adminService } from '../../services/adminService';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const PRIORITY_META = {
  low: { label: 'Thấp', color: 'bg-gray-100 text-gray-600' },
  medium: { label: 'Trung bình', color: 'bg-yellow-100 text-yellow-700' },
  high: { label: 'Cao', color: 'bg-orange-100 text-orange-700' },
  urgent: { label: 'Khẩn cấp', color: 'bg-red-100 text-red-700' },
};

const CATEGORY_OPTIONS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'technical', label: 'Kỹ thuật' },
  { key: 'billing', label: 'Thanh toán' },
  { key: 'approval', label: 'Duyệt dịch vụ' },
  { key: 'account', label: 'Tài khoản' },
  { key: 'feature', label: 'Yêu cầu tính năng' },
  { key: 'other', label: 'Khác' },
];

const STATUS_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'open', label: 'Mở' },
  { key: 'in_progress', label: 'Đang xử lý' },
  { key: 'resolved', label: 'Đã giải quyết' },
  { key: 'closed', label: 'Đã đóng' },
];

const STATUS_META = {
  open: { label: 'Mở', color: 'bg-blue-100 text-blue-700', icon: Ticket },
  in_progress: { label: 'Đang xử lý', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  waiting_for_user: { label: 'Chờ user', color: 'bg-purple-100 text-purple-700', icon: MessageSquare },
  resolved: { label: 'Đã giải quyết', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  closed: { label: 'Đã đóng', color: 'bg-gray-100 text-gray-600', icon: XCircle },
};

// BE list endpoint trả về TicketSummary { ticket, lastMessage, ticketCode, lastMessagePreview }.
// BE detail endpoint trả về TicketView { ticket, messages: [] }.
// BE đã enrich thêm senderName, senderAvatar, senderPublicId vào ticket và senderName vào messages.
const normalizeTicket = (raw) => {
  const t = raw?.ticket || raw; // fallback nếu BE trả phẳng
  const id = t?.publicId || t?.public_id || raw?.publicId || raw?.public_id || raw?.id || t?.id;
  const senderType = t?.senderType || t?.sender_type || raw?.senderType || raw?.userRole || 'user';
  const senderName = t?.senderName || t?.sender_name || raw?.senderName || (senderType === 'partner' ? 'Đối tác' : 'Khách');
  return {
    id,
    ticketCode: raw?.ticketCode || raw?.ticket_code || t?.ticketCode || id,
    subject: t?.subject || '(Không có tiêu đề)',
    category: t?.category || raw?.category,
    priority: t?.priority || 'normal',
    status: t?.status || 'open',
    userName: senderName,
    userEmail: t?.senderEmail || t?.sender_email || raw?.senderEmail || '',
    userAvatar: t?.senderAvatar || t?.sender_avatar || raw?.senderAvatar || null,
    userRole: senderType,
    assignedTo: t?.assignedTo || t?.assigned_to || raw?.assignedAdminName,
    createdAt: t?.createdAt || t?.created_at,
    updatedAt: t?.updatedAt || t?.updated_at,
    lastMessagePreview: raw?.lastMessagePreview || raw?.last_message_preview || (raw?.lastMessage?.body || '').slice(0, 80),
    messageCount: raw?.messageCount || raw?.message_count || (Array.isArray(raw?.messages) ? raw.messages.length : 0),
    messages: Array.isArray(raw?.messages)
      ? raw.messages.map((m) => ({
          id: m.publicId || m.public_id || m.id,
          body: m.body || m.content || '',
          senderType: m.senderType || m.sender_type || 'user',
          senderName: m.senderName || m.sender_name || '',
          createdAt: m.createdAt || m.created_at,
        }))
      : [],
  };
};

export default function AdminSupport() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({ total: 0, open: 0, in_progress: 0, resolved: 0, closed: 0, waiting_for_user: 0 });
  const [statusTab, setStatusTab] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewing, setViewing] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [sending, setSending] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const detailPollRef = useRef(null);

  const fetchTickets = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const params = {};
      if (statusTab !== 'all') params.status = statusTab;
      const list = await adminService.listSupportTickets(params);
      const items = Array.isArray(list?.items) ? list.items : (Array.isArray(list) ? list : []);
      const normalized = items.map(normalizeTicket);
      setTickets(normalized);
      setStats({
        total: normalized.length,
        open: normalized.filter((t) => t.status === 'open').length,
        in_progress: normalized.filter((t) => t.status === 'in_progress').length,
        waiting_for_user: normalized.filter((t) => t.status === 'waiting_for_user').length,
        resolved: normalized.filter((t) => t.status === 'resolved').length,
        closed: normalized.filter((t) => t.status === 'closed').length,
      });
    } catch (err) {
      setLoadError(err.normalized?.message || err.message || 'Không tải được danh sách hỗ trợ');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchTickets(); }, [statusTab]);

  const fetchTicketDetail = async (ticketId) => {
    setIsLoadingDetail(true);
    try {
      const data = await adminService.getSupportTicket(ticketId);
      setViewing(normalizeTicket(data));
    } catch (err) {
      dispatch(showToast({ type: 'error', message: err.normalized?.message || err.message || 'Không tải được chi tiết ticket' }));
    } finally {
      setIsLoadingDetail(false);
    }
  };

  // Poll detail khi mở modal
  useEffect(() => {
    if (!viewing?.id) return undefined;
    detailPollRef.current = setInterval(() => fetchTicketDetail(viewing.id), 5000);
    return () => clearInterval(detailPollRef.current);
  }, [viewing?.id]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        return (
          (t.subject || '').toLowerCase().includes(q) ||
          (t.userName || '').toLowerCase().includes(q) ||
          (t.userEmail || '').toLowerCase().includes(q) ||
          (t.ticketCode || '').toLowerCase().includes(q)
        );
      }
      return true;
    }).sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
  }, [tickets, categoryFilter, searchTerm]);

  const handleReply = async () => {
    if (!viewing || !replyText.trim() || sending) return;
    setSending(true);
    try {
      await adminService.sendSupportMessage(viewing.id, replyText.trim());
      dispatch(showToast({ type: 'success', message: 'Đã gửi phản hồi' }));
      setReplyText('');
      await fetchTicketDetail(viewing.id);
      fetchTickets();
    } catch (err) {
      dispatch(showToast({ type: 'error', message: err.normalized?.message || err.message || 'Gửi phản hồi thất bại' }));
    } finally {
      setSending(false);
    }
  };

  const handleUpdateStatus = async (newStatus) => {
    if (!viewing || updatingStatus) return;
    setUpdatingStatus(true);
    try {
      await adminService.updateSupportTicketStatus(viewing.id, newStatus);
      dispatch(showToast({ type: 'success', message: `Đã cập nhật trạng thái thành "${STATUS_META[newStatus]?.label}"` }));
      await fetchTicketDetail(viewing.id);
      fetchTickets();
    } catch (err) {
      dispatch(showToast({ type: 'error', message: err.normalized?.message || err.message || 'Cập nhật trạng thái thất bại' }));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const categoryLabel = (key) => CATEGORY_OPTIONS.find((c) => c.key === key)?.label || key || 'Khác';

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Hỗ trợ & Ticket"
        subtitle={`${stats.total} ticket · ${stats.open + stats.in_progress} chưa xử lý`}
        actions={
          <Button variant="outline" onClick={fetchTickets} disabled={isLoading}>
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} /> Làm mới
          </Button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <StatCard label="Tổng" value={stats.total} icon={<Headphones className="text-[#0A68FF]" />} />
        <StatCard label="Mở" value={stats.open} icon={<Ticket className="text-blue-500" />} />
        <StatCard label="Đang xử lý" value={stats.in_progress} icon={<Clock className="text-yellow-500" />} />
        <StatCard label="Chờ user" value={stats.waiting_for_user} icon={<MessageSquare className="text-purple-500" />} />
        <StatCard label="Đã giải quyết" value={stats.resolved} icon={<CheckCircle2 className="text-green-500" />} />
        <StatCard label="Đã đóng" value={stats.closed} icon={<XCircle className="text-gray-500" />} />
      </div>

      <div className="bg-white rounded-xl p-2 shadow-sm flex gap-1 overflow-x-auto">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 ${
              statusTab === tab.key ? 'bg-[#0A68FF] text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
            <span className={`px-2 py-0.5 rounded-full text-xs ${statusTab === tab.key ? 'bg-white/20' : 'bg-gray-200 text-gray-600'}`}>
              {stats[tab.key] || 0}
            </span>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Tìm theo tiêu đề, người gửi, email, mã phiếu..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          />
        </div>
        <div className="relative">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2.5 border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 inline-flex items-center gap-2"
          >
            <Filter size={18} />
            {categoryFilter === 'all' ? 'Tất cả loại' : categoryLabel(categoryFilter)}
            <ChevronDown size={16} />
          </button>
          {showFilters && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowFilters(false)} />
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-20">
                {CATEGORY_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => { setCategoryFilter(opt.key); setShowFilters(false); }}
                    className={`w-full text-left px-4 py-2 hover:bg-gray-50 text-sm ${
                      categoryFilter === opt.key ? 'bg-blue-50 text-[#0A68FF] font-medium' : ''
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {loadError ? (
        <ErrorState
          title="Không tải được danh sách ticket"
          message={loadError}
          onRetry={fetchTickets}
        />
      ) : isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
        </div>
      ) : filteredTickets.length === 0 ? (
        <EmptyState
          icon={<Headphones className="w-12 h-12" />}
          title="Không có ticket nào"
          description="Ticket hỗ trợ từ users sẽ hiển thị ở đây"
        />
      ) : (
        <div className="space-y-3">
          {filteredTickets.map((ticket, idx) => (
            <TicketRow
              key={ticket.id || `t-${idx}`}
              ticket={ticket}
              onView={() => fetchTicketDetail(ticket.id)}
              categoryLabel={categoryLabel}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={!!viewing}
        onClose={() => { setViewing(null); setReplyText(''); }}
        title="Chi tiết Ticket hỗ trợ"
        size="lg"
      >
        {viewing && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 pb-4 border-b border-gray-100 flex-wrap">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-mono text-xs text-gray-400">#{viewing.ticketCode}</span>
                  <StatusBadge
                    status={viewing.status}
                    statusLabels={Object.fromEntries(Object.entries(STATUS_META).map(([k, v]) => [k, v.label]))}
                  />
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_META[viewing.priority]?.color || PRIORITY_META.medium.color}`}>
                    {PRIORITY_META[viewing.priority]?.label || 'Trung bình'}
                  </span>
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
                    {categoryLabel(viewing.category)}
                  </span>
                </div>
                <h3 className="font-bold text-gray-900 text-lg">{viewing.subject}</h3>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-gray-50 to-blue-50/40 rounded-xl">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 overflow-hidden text-white text-sm font-bold ${
                viewing.userRole === 'partner'
                  ? 'bg-gradient-to-br from-orange-400 to-[#FF6436]'
                  : 'bg-gradient-to-br from-blue-500 to-indigo-600'
              }`}>
                {viewing.userAvatar ? (
                  <img src={viewing.userAvatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  (viewing.userName || 'U').charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm truncate">{viewing.userName}</p>
                {viewing.userEmail && (
                  <p className="text-xs text-gray-500 truncate">{viewing.userEmail}</p>
                )}
              </div>
              <div className="text-right text-xs text-gray-400 shrink-0">
                {viewing.createdAt ? new Date(viewing.createdAt).toLocaleString('vi-VN') : ''}
              </div>
            </div>

            <div className="space-y-4 max-h-[420px] overflow-y-auto px-1">
              {isLoadingDetail ? (
                <div className="flex justify-center py-8"><Loader2 className="animate-spin text-blue-600" size={24} /></div>
              ) : viewing.messages.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">Chưa có tin nhắn nào</p>
              ) : (
                viewing.messages.map((msg) => {
                  const isAdmin = msg.senderType === 'admin';
                  return (
                    <div key={msg.id} className={`flex gap-3 ${isAdmin ? 'flex-row-reverse' : ''}`}>
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isAdmin ? 'bg-[#0A68FF] text-white' : viewing.userRole === 'partner' ? 'bg-[#FF6436] text-white' : 'bg-blue-500 text-white'
                      }`}>
                        {isAdmin ? 'A' : (viewing.userName?.charAt(0) || 'U')}
                      </div>
                      <div className={`flex-1 max-w-[80%] ${isAdmin ? 'text-right' : ''}`}>
                        <div className={`inline-block px-4 py-2.5 rounded-2xl ${
                          isAdmin ? 'bg-[#0A68FF] text-white rounded-br-sm' : 'bg-gray-100 text-gray-900 rounded-bl-sm'
                        }`}>
                          {isAdmin && msg.senderName && (
                            <p className="text-xs opacity-70 mb-1">{msg.senderName}</p>
                          )}
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.body}</p>
                        </div>
                        <p className={`text-xs text-gray-400 mt-1 ${isAdmin ? 'text-right' : ''}`}>
                          {msg.createdAt ? new Date(msg.createdAt).toLocaleString('vi-VN') : ''}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {viewing.status !== 'closed' && (
              <div className="pt-4 border-t border-gray-100 space-y-3">
                <textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Nhập phản hồi của bạn..."
                  rows={3}
                  disabled={sending}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20 resize-none text-sm"
                />
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <select
                    value={viewing.status}
                    disabled={updatingStatus}
                    onChange={(e) => handleUpdateStatus(e.target.value)}
                    className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
                  >
                    <option value="open">Mở</option>
                    <option value="in_progress">Đang xử lý</option>
                    <option value="waiting_for_user">Chờ user</option>
                    <option value="resolved">Đã giải quyết</option>
                    <option value="closed">Đã đóng</option>
                  </select>
                  <Button
                    className="!bg-[#0A68FF]"
                    disabled={!replyText.trim() || sending}
                    onClick={handleReply}
                  >
                    {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                    {sending ? 'Đang gửi...' : 'Gửi phản hồi'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </motion.div>
  );
}

function TicketRow({ ticket, onView, categoryLabel }) {
  const sm = STATUS_META[ticket.status] || STATUS_META.open;
  const pm = PRIORITY_META[ticket.priority] || PRIORITY_META.medium;
  const isPartner = ticket.userRole === 'partner';
  const initial = (ticket.userName || 'U').charAt(0).toUpperCase();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md hover:border-indigo-200 border border-transparent transition-all cursor-pointer"
      onClick={onView}
    >
      <div className="flex items-start gap-3 flex-wrap">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 overflow-hidden text-white text-sm font-bold ${
          isPartner
            ? 'bg-gradient-to-br from-orange-400 to-[#FF6436]'
            : 'bg-gradient-to-br from-blue-500 to-indigo-600'
        }`}>
          {ticket.userAvatar ? (
            <img src={ticket.userAvatar} alt="" className="w-full h-full object-cover" />
          ) : (
            initial
          )}
        </div>
        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-mono text-xs text-gray-400">#{ticket.ticketCode}</span>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${sm.color}`}>{sm.label}</span>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${pm.color}`}>{pm.label}</span>
            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
              {categoryLabel(ticket.category)}
            </span>
          </div>
          <p className="font-semibold text-gray-900 text-sm mb-1 line-clamp-1">{ticket.subject}</p>
          <p className="text-xs text-gray-500 flex items-center gap-2 flex-wrap">
            <span className="font-medium text-gray-700">
              {isPartner ? 'Đối tác' : 'Khách'} · {ticket.userName}
            </span>
            {ticket.userEmail && (
              <>
                <span className="text-gray-300">·</span>
                <span className="text-gray-500">{ticket.userEmail}</span>
              </>
            )}
          </p>
          {ticket.lastMessagePreview && (
            <p className="text-xs text-gray-400 mt-1.5 line-clamp-1 italic">
              💬 {ticket.lastMessagePreview}
            </p>
          )}
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs text-gray-400">{formatRelativeTime(ticket.updatedAt)}</p>
          <p className="text-xs text-gray-400 mt-1">
            {ticket.messageCount || ticket.messages?.length || 0} tin nhắn
          </p>
          <button
            onClick={(e) => { e.stopPropagation(); onView(); }}
            className="mt-2 px-3 py-1.5 text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg inline-flex items-center gap-1 font-medium"
          >
            <Eye size={12} /> Xem
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function formatRelativeTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now - date;
  const diffMin = Math.floor(diffMs / (60 * 1000));
  const diffHour = Math.floor(diffMs / (3600 * 1000));
  const diffDay = Math.floor(diffMs / (86400 * 1000));

  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  if (diffHour < 24) return `${diffHour} giờ trước`;
  if (diffDay < 7) return `${diffDay} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}
