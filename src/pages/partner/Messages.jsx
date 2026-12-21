import { useState, useEffect } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Send, Paperclip, Smile, Loader2, MessageSquare, ChevronLeft } from 'lucide-react';
import { PageHeader, EmptyState, LoadingState, ErrorState } from '../../components/common';
import { chatService } from '../../services/api';
import { partnerService } from '../../services/partnerService';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const formatTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
};

const normalizeMessage = (m) => ({
  id: m.publicId || m.id,
  from: m.senderRole === 'partner' ? 'me' : 'them',
  text: m.body || '',
  time: m.createdAt,
  pending: false,
});

const normalizeConversation = (c) => ({
  id: c.publicId,
  name: c.userName || 'Khách hàng',
  avatar: c.userAvatar || `https://i.pravatar.cc/100?u=${c.publicId}`,
  lastMsg: c.lastMessage?.body || '',
  time: c.lastMessageAt,
  unread: c.partnerUnread || 0,
});

export default function PartnerMessages() {
  const dispatch = useDispatch();
  const { conversationId } = useParams();
  const { unreadMessageCount = 0, refreshUnreadMessages } = useOutletContext() ?? {};
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(conversationId || null);
  const [history, setHistory] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [inboxRefresh, setInboxRefresh] = useState(0);

  const activeConv = conversations.find((conversation) => conversation.id === activeId);
  const activeConversationId = activeConv?.id;
  const messagesToShow = history?.id === activeConversationId ? history?.messages ?? [] : [];

  const retryConversations = () => {
    setIsLoading(true);
    setLoadError(null);
    setInboxRefresh((version) => version + 1);
  };

  useEffect(() => {
    setActiveId(conversationId || null);
  }, [conversationId]);

  useEffect(() => {
    let cancelled = false;

    async function loadConversations() {
      try {
        const response = await partnerService.listPartnerConversations({ page: 0, size: 100 });
        if (cancelled) return;
        const items = response?.items ?? response;
        const list = Array.isArray(items) ? items.map(normalizeConversation) : [];
        if (conversationId && !list.some((conversation) => conversation.id === conversationId)) {
          const linked = await chatService.getPartnerConversation(conversationId);
          if (linked?.publicId) list.unshift(normalizeConversation(linked));
        }
        if (cancelled) return;
        setConversations(list);
        setLoadError(null);
      } catch (error) {
        if (!cancelled) setLoadError(error.normalized?.message || 'Không tải được cuộc trò chuyện.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadConversations();
    return () => { cancelled = true; };
  }, [conversationId, unreadMessageCount, inboxRefresh]);

  useEffect(() => {
    if (!activeConversationId) return undefined;
    let cancelled = false;
    let loading = false;
    let needsInitialRead = true;

    async function loadMessages() {
      if (loading) return;
      loading = true;
      try {
        const response = await partnerService.listPartnerMessages(activeConversationId, { page: 0, size: 200 });
        const items = response?.items ?? response;
        if (cancelled || !Array.isArray(items)) return;
        setHistory({ id: activeConversationId, messages: items.map(normalizeMessage) });

        const hasUnread = items.some((message) => message.senderRole === 'user' && message.isRead === false);
        if (document.hidden || (!needsInitialRead && !hasUnread)) return;
        await chatService.markPartnerRead(activeConversationId);
        if (cancelled) return;
        needsInitialRead = false;
        setConversations((previous) => previous.map((conversation) =>
          conversation.id === activeConversationId && conversation.unread > 0
            ? { ...conversation, unread: 0 }
            : conversation
        ));
        refreshUnreadMessages?.();
      } catch {
        // Retry on the next refresh without clearing the last visible messages.
      } finally {
        loading = false;
      }
    }

    loadMessages();
    const timer = setInterval(loadMessages, 5000);
    window.addEventListener('focus', loadMessages);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', loadMessages);
    };
  }, [activeConversationId, inboxRefresh, refreshUnreadMessages]);

  const filteredConversations = conversations.filter((c) =>
    !searchTerm || c.name?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!draft.trim() || !activeConv || isSending) return;
    const content = draft.trim();
    setIsSending(true);
    try {
      await partnerService.sendPartnerMessage(activeConv.id, content);
      setDraft('');
      setInboxRefresh((version) => version + 1);
    } catch (err) {
      dispatch(showToast({ type: 'error', message: err.normalized?.message || err.message || 'Gui tin nhan that bai' }));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader title="Tin nhắn" subtitle={conversations.length + " cuộc trò chuyện"} />

      {loadError ? (
        <ErrorState
          title="Không tải được tin nhắn"
          message={loadError}
          onRetry={retryConversations}
        />
      ) : (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden h-[calc(100vh-220px)] flex">
          <div className={`w-full md:w-80 border-r flex flex-col ${activeConv ? 'hidden md:flex' : 'flex'}`}>
            <div className="p-3 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  placeholder="Tim cuoc tro chuyen..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {isLoading ? (
                <div className="p-8 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-6 text-center text-sm text-gray-500">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  Chua co cuoc tro chuyen nao
                </div>
              ) : (
                filteredConversations.map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    aria-pressed={activeId === conv.id}
                    onClick={() => setActiveId(conv.id)}
                    className={`flex w-full items-center gap-3 p-3 text-left hover:bg-gray-50 border-b transition-colors ${
                      activeId === conv.id ? 'bg-[#FFF0EB]' : ''
                    }`}
                  >
                    <span className="relative shrink-0">
                      <img src={conv.avatar} alt="" className="w-12 h-12 rounded-full object-cover"
                        onError={(e) => { e.target.style.display = 'none'; }} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex justify-between">
                        <span className="font-medium text-gray-900 truncate">{conv.name}</span>
                        <span className="text-xs text-gray-400 shrink-0">{conv.time ? formatTime(conv.time) : ''}</span>
                      </span>
                      <span className="block text-sm text-gray-500 truncate">{conv.lastMsg}</span>
                    </span>
                    {conv.unread > 0 && (
                      <span className="min-w-5 h-5 px-1 bg-[#FF6436] text-white text-xs rounded-full flex items-center justify-center shrink-0">
                        {conv.unread > 99 ? '99+' : conv.unread}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>

          <div className={`flex-1 flex flex-col ${activeConv ? 'flex' : 'hidden md:flex'}`}>
            {activeConv ? (
              <>
                <div className="flex items-center gap-3 p-3 border-b">
                  <button onClick={() => setActiveId(null)} className="md:hidden p-2 hover:bg-gray-100 rounded-lg">
                    <ChevronLeft size={18} />
                  </button>
                  <img src={activeConv.avatar} alt={activeConv.name} className="w-10 h-10 rounded-full object-cover"
                    onError={(e) => { e.target.style.display = 'none'; }} />
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{activeConv.name}</p>
                  </div>
                </div>

                <div role="log" aria-label="Nội dung cuộc trò chuyện" className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
                  {messagesToShow.length === 0 ? (
                    <div className="text-center text-sm text-gray-400 py-8">Chua co tin nhan nao. Hay bat dau cuoc tro chuyen!</div>
                  ) : (
                    messagesToShow.map((msg) => (
                      <div key={msg.id} className={`flex ${msg.from === 'me' ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[70%] px-4 py-2 rounded-2xl ${
                            msg.from === 'me'
                              ? 'bg-[#FF6436] text-white rounded-br-sm'
                              : 'bg-white text-gray-900 rounded-bl-sm shadow-sm'
                          } ${msg.pending ? 'opacity-60' : ''}`}
                        >
                          <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                          <p className={`text-xs mt-1 ${msg.from === 'me' ? 'text-white/70' : 'text-gray-400'}`}>
                            {formatTime(msg.time)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleSend} className="p-3 border-t bg-white">
                  <div className="flex items-center gap-2">
                    <button type="button" className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
                      <Paperclip size={18} />
                    </button>
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Nhap tin nhan..."
                      disabled={isSending}
                      className="flex-1 px-4 py-2 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
                    />
                    <button type="button" className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
                      <Smile size={18} />
                    </button>
                    <button
                      type="submit"
                      disabled={!draft.trim() || isSending}
                      className="p-2 bg-[#FF6436] text-white rounded-full hover:bg-[#E85A2A] disabled:opacity-50"
                    >
                      {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send size={18} />}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="hidden md:flex flex-1 items-center justify-center text-gray-400">
                <EmptyState
                  icon={<MessageSquare className="w-12 h-12" />}
                  title="Chon mot cuoc tro chuyen"
                  description="Hoac doi khach hang nhan tin cho ban"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}

