import { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, Send, MessageSquare, Loader2, AlertCircle, ChevronLeft } from 'lucide-react';
import { PageHeader, EmptyState, Skeleton } from '../../components/common';
import { chatService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const fmtTime = (iso) => {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  } catch { return ''; }
};

function mapMessages(items) {
  if (!Array.isArray(items)) return [];
  return items.map((it) => ({
    id: it.publicId ?? it.id,
    senderRole: it.senderRole ?? it.sender_role,
    body: it.body ?? it.content ?? '',
    createdAt: it.createdAt ?? it.created_at,
    messageType: it.messageType ?? it.message_type,
    attachmentUrl: it.attachmentUrl ?? it.attachment_url,
    attachmentName: it.attachmentName ?? it.attachment_name,
  }));
}

export default function UserChat() {
  const dispatch = useDispatch();
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [draft, setDraft] = useState('');
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingMsgs, setIsLoadingMsgs] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [listError, setListError] = useState(null);
  const scrollRef = useRef(null);
  const pollRef = useRef(null);

  const loadList = async () => {
    setIsLoadingList(true);
    setListError(null);
    try {
      const res = await chatService.listConversations({ page: 0, size: 100 });
      if (res?.success && res.data) {
        setConversations(res.data.items || []);
        if (!activeId && res.data.items?.length > 0) {
          setActiveId(res.data.items[0].publicId);
        }
      } else {
        setConversations([]);
      }
    } catch (e) {
      setListError(e.normalized?.message || 'Khong the tai danh sach cuoc tro chuyen');
    } finally {
      setIsLoadingList(false);
    }
  };

  useEffect(() => { loadList(); }, []);

  useEffect(() => {
    if (!activeId) { setMessages([]); return; }
    let cancelled = false;
    const load = async () => {
      setIsLoadingMsgs(true);
      try {
        const res = await chatService.listMessages(activeId, { page: 0, size: 200 });
        if (!cancelled && res?.success && res.data) {
          setMessages(mapMessages(res.data.items || []));
          chatService.markRead(activeId).catch(() => {});
        }
      } catch { /* ignore */ }
      finally { if (!cancelled) setIsLoadingMsgs(false); }
    };
    load();
    return () => { cancelled = true; };
  }, [activeId]);

  // Polling mỗi 5s cho realtime (REST fallback)
  useEffect(() => {
    if (!activeId) return undefined;
    pollRef.current = setInterval(async () => {
      try {
        const res = await chatService.listMessages(activeId, { page: 0, size: 200 });
        if (res?.success && res.data) setMessages(mapMessages(res.data.items || []));
      } catch { /* ignore */ }
    }, 5000);
    return () => clearInterval(pollRef.current);
  }, [activeId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, activeId]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.publicId === activeId) || null,
    [conversations, activeId]
  );

  const filtered = useMemo(() => {
    if (!searchTerm) return conversations;
    const q = searchTerm.toLowerCase();
    return conversations.filter((c) =>
      (c.partnerName || '').toLowerCase().includes(q) ||
      (c.service?.name || '').toLowerCase().includes(q)
    );
  }, [conversations, searchTerm]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || isSending || !activeId) return;
    setIsSending(true);
    const optimistic = {
      id: `tmp-${Date.now()}`,
      senderRole: 'user',
      body: text,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setMessages((prev) => [...prev, optimistic]);
    setDraft('');
    try {
      await chatService.sendMessage(activeId, { body: text, messageType: 'text' });
      // Reload từ backend
      const list = await chatService.listMessages(activeId, { page: 0, size: 200 });
      if (list?.success && list.data?.items) setMessages(mapMessages(list.data.items));
      loadList();
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setDraft(text);
      dispatch(showToast({ type: 'error', message: 'Gui tin nhan that bai' }));
    } finally { setIsSending(false); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader title="Tin nhan" subtitle={`${conversations.length} cuoc tro chuyen`} />

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden h-[calc(100vh-220px)] flex">
        {/* Conversation List */}
        <div className={`w-full md:w-80 border-r flex flex-col ${activeConv ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-3 border-b">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text" placeholder="Tim theo ten doi tac..."
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {isLoadingList ? (
              <div className="p-4 space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton circle width={48} height={48} />
                    <div className="flex-1 space-y-2"><Skeleton width="60%" height={14} /><Skeleton width="80%" height={12} /></div>
                  </div>
                ))}
              </div>
            ) : listError ? (
              <div className="p-6 text-center">
                <AlertCircle size={32} className="mx-auto mb-2 text-red-400" />
                <p className="text-sm text-red-600">{listError}</p>
                <button onClick={loadList} className="mt-3 text-sm text-blue-600 hover:underline">Thu lai</button>
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState icon={MessageSquare} title="Chua co cuoc tro chuyen"
                description="Vao trang dich vu va nhan tin voi doi tac de bat dau tro chuyen." />
            ) : (
              filtered.map((conv) => {
                const isActive = activeId === conv.publicId;
                const unread = conv.userUnread ?? 0;
                const lastMsgBody = conv.lastMessage?.body || '';
                return (
                  <div key={conv.publicId}
                    onClick={() => setActiveId(conv.publicId)}
                    className={`flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b transition-colors ${isActive ? 'bg-blue-50/50' : ''}`}
                  >
                    <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-lg shrink-0">
                      {(conv.partnerName || 'P').charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between">
                        <p className={`font-medium truncate ${unread > 0 ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
                          {conv.partnerName || 'Doi tac'}
                        </p>
                        <span className="text-xs text-gray-400 shrink-0 ml-2">{fmtTime(conv.lastMessageAt)}</span>
                      </div>
                      <p className={`text-sm truncate ${unread > 0 ? 'text-gray-900' : 'text-gray-500'}`}>
                        {conv.service?.name ? `[${conv.service.name}] ` : ''}{lastMsgBody || 'Bat dau cuoc tro chuyen'}
                      </p>
                    </div>
                    {unread > 0 && (
                      <div className="w-5 h-5 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center flex-shrink-0">
                        {unread > 9 ? '9+' : unread}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className={`flex-1 flex flex-col ${activeConv ? 'flex' : 'hidden md:flex'}`}>
          {activeConv ? (
            <>
              <div className="flex items-center gap-3 p-3 border-b bg-white">
                <button onClick={() => setActiveId(null)} className="md:hidden p-2 hover:bg-gray-100 rounded-lg">
                  <ChevronLeft size={18} />
                </button>
                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0">
                  {(activeConv.partnerName || 'P').charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{activeConv.partnerName || 'Doi tac'}</p>
                  <p className="text-xs text-gray-500">
                    {activeConv.service?.name ? `Hoi ve: ${activeConv.service.name}` : 'Doi tac'}
                    {activeConv.booking?.orderCode ? ` - Don: ${activeConv.booking.orderCode}` : ''}
                  </p>
                </div>
              </div>

              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
                {isLoadingMsgs ? (
                  <div className="flex justify-center py-8 text-gray-400"><Loader2 className="animate-spin" size={20} /></div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-gray-400 py-12">
                    <MessageSquare size={32} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm">Chua co tin nhan nao</p>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderRole === 'user';
                    return (
                      <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] px-4 py-2 rounded-2xl ${
                          isMine ? 'bg-blue-600 text-white rounded-br-sm' : 'bg-white text-gray-900 rounded-bl-sm shadow-sm'
                        } ${msg.pending ? 'opacity-60' : ''}`}>
                          <p className="text-sm whitespace-pre-wrap break-words">{msg.body}</p>
                          <p className={`text-xs mt-1 ${isMine ? 'text-white/70' : 'text-gray-400'}`}>
                            {fmtTime(msg.createdAt)}{msg.pending ? ' - dang gui...' : ''}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="p-3 border-t bg-white flex items-center gap-2">
                <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)}
                  placeholder="Nhap tin nhan..." disabled={isSending}
                  className="flex-1 px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-gray-50" />
                <button type="submit" disabled={!draft.trim() || isSending}
                  className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center">
                  {isSending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
              </form>
            </>
          ) : (
            <div className="hidden md:flex flex-1 items-center justify-center text-gray-400">
              <div className="text-center">
                <MessageSquare size={48} className="mx-auto mb-4 opacity-30" />
                <p>Chon mot cuoc tro chuyen</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
