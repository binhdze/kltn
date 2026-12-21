import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Send, MessageCircle, BadgeCheck
} from 'lucide-react';
import Button from './Button';
import { chatService } from '../../services/api';

const QUICK_TEMPLATES = [
  'Xin chào, tôi muốn hỏi về dịch vụ này',
  'Dịch vụ còn trống trong những ngày nào?',
  'Có chương trình khuyến mãi nào không?',
  'Giá đã bao gồm những gì?',
];

const normalizeMessage = (message) => ({
  id: message.publicId || message.id,
  from: message.senderRole === 'user' ? 'user' : 'partner',
  text: message.body || '',
  time: message.createdAt,
  pending: false,
});

export default function ChatModal({ isOpen, onClose, provider, serviceContext }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [openError, setOpenError] = useState('');
  const [sendError, setSendError] = useState('');
  const [openAttempt, setOpenAttempt] = useState(0);
  const scrollRef = useRef(null);
  const sessionRef = useRef(null);

  const partnerPublicId = provider?.publicId || provider?.id;
  const servicePublicId = typeof serviceContext === 'object'
    ? serviceContext?.publicId || serviceContext?.id || null
    : null;
  const serviceName = typeof serviceContext === 'string'
    ? serviceContext
    : serviceContext?.name || '';
  const conversationKey = JSON.stringify([partnerPublicId, servicePublicId]);
  const activeConvId = isOpen && conversation?.key === conversationKey ? conversation.id : null;

  useEffect(() => {
    setDraft('');
  }, [conversationKey]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const session = { sending: false };
    sessionRef.current = session;
    setConversation(null);
    setMessages([]);
    setIsSending(false);
    setOpenError('');
    setSendError('');

    async function openConversation() {
      try {
        const result = await chatService.openConversation({
          partnerPublicId,
          servicePublicId,
          subject: serviceName || 'Hỏi về dịch vụ',
        });
        if (sessionRef.current !== session) return;
        const id = result?.conversation?.publicId;
        if (id) setConversation({ key: conversationKey, id });
        else setOpenError('Không mở được cuộc trò chuyện. Vui lòng thử lại.');
      } catch (error) {
        if (sessionRef.current !== session) return;
        setOpenError(error.normalized?.message || 'Không mở được cuộc trò chuyện. Vui lòng thử lại.');
      }
    }

    if (partnerPublicId) openConversation();
    else setOpenError('Không tìm thấy thông tin đối tác để nhắn tin.');

    return () => {
      sessionRef.current = null;
    };
  }, [isOpen, partnerPublicId, servicePublicId, serviceName, conversationKey, openAttempt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!activeConvId || isSending) return undefined;
    let cancelled = false;
    let loading = false;
    async function refreshMessages(markRead = false) {
      if (loading) return;
      loading = true;
      try {
        const result = await chatService.listMessages(activeConvId, { page: 0, size: 200 });
        if (cancelled || !Array.isArray(result?.items)) return;
        setMessages(result.items.map(normalizeMessage));
        if (markRead) chatService.markRead(activeConvId).catch(() => {});
      } catch {
        // Keep the last visible messages until history can be fetched again.
      } finally {
        loading = false;
      }
    }
    refreshMessages(true);
    const interval = setInterval(refreshMessages, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeConvId, isSending]);

  const sendMessage = async (value) => {
    const text = value.trim();
    const session = sessionRef.current;
    if (!text || !activeConvId || !session || session.sending) return;
    session.sending = true;
    setIsSending(true);
    setSendError('');
    setDraft('');

    const optimisticMessage = {
      id: 'tmp-' + Date.now(),
      from: 'user',
      text,
      time: new Date().toISOString(),
      pending: true,
    };
    setMessages((previous) => [...previous, optimisticMessage]);

    try {
      const result = await chatService.sendMessage(activeConvId, { body: text });
      if (sessionRef.current !== session) return;
      const sent = result?.message
        ? normalizeMessage(result.message)
        : { ...optimisticMessage, pending: false };
      setMessages((previous) => previous.map((message) =>
        message.id === optimisticMessage.id ? sent : message
      ));
    } catch (error) {
      if (sessionRef.current !== session) return;
      setMessages((previous) => previous.filter((message) => message.id !== optimisticMessage.id));
      setDraft(text);
      setSendError(error.normalized?.message || 'Chưa gửi được tin nhắn. Vui lòng thử lại.');
    } finally {
      if (sessionRef.current === session) {
        session.sending = false;
        setIsSending(false);
      }
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(draft);
  };

  const formatTime = (iso) => {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && provider && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[10000] bg-black/50 backdrop-blur-sm"
          />

          {/* Modal - đặt ở góc phải dưới trên desktop, full screen trên mobile */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            role="dialog"
            aria-modal="true"
            aria-label={'Trò chuyện với ' + provider.name}
            className="fixed z-[10001] bg-white shadow-2xl
              inset-0 md:inset-auto md:bottom-6 md:right-6
              md:w-[420px] md:h-[600px] md:max-h-[80vh] md:rounded-2xl
              rounded-t-2xl md:rounded-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0A68FF] to-[#003399] text-white px-4 py-3 flex items-center gap-3">
              {provider.avatar ? (
                <img
                  src={provider.avatar}
                  alt={provider.name}
                  className="w-10 h-10 rounded-full object-cover border-2 border-white/30"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold">
                  {provider.name?.charAt(0)?.toUpperCase() || 'P'}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <h3 className="font-semibold text-sm truncate">{provider.name}</h3>
                  {provider.verified && <BadgeCheck size={14} className="text-blue-200 shrink-0" />}
                </div>
                <p className="text-xs text-white/80 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  Đang online · Phản hồi {provider.responseTime || 'trong vài giờ'}
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng cuộc trò chuyện"
                onClick={onClose}
                className="p-1.5 hover:bg-white/20 rounded-lg shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            {/* Service context */}
            {serviceContext && (
              <div className="px-4 py-2 bg-blue-50 border-b border-blue-100 text-xs text-gray-700">
                💬 Đang hỏi về: <span className="font-semibold">{serviceName}</span>
              </div>
            )}

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-2 bg-gray-50">
              {!activeConvId && (
                <div className="py-6 text-center text-sm">
                  {openError ? (
                    <>
                      <p role="alert" className="mb-2 text-red-700">{openError}</p>
                      <Button size="sm" variant="outline" onClick={() => setOpenAttempt((attempt) => attempt + 1)}>
                        Thử lại
                      </Button>
                    </>
                  ) : (
                    <p role="status" className="text-gray-500">Đang mở cuộc trò chuyện…</p>
                  )}
                </div>
              )}
              {activeConvId && messages.length === 0 && (
                <div className="text-center py-8">
                  <MessageCircle className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm text-gray-500 mb-3">
                    Bắt đầu cuộc trò chuyện với {provider.name}
                  </p>
                  <div className="space-y-1.5">
                    {QUICK_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        disabled={isSending}
                        onClick={() => sendMessage(tpl)}
                        className="block w-full text-left px-3 py-2 bg-white hover:bg-blue-50 rounded-lg text-xs text-gray-700 border border-gray-200 transition-colors"
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${
                    msg.from === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[75%] px-3 py-2 rounded-2xl text-sm ${
                      msg.from === 'user'
                        ? 'bg-[#0A68FF] text-white rounded-br-md'
                        : 'bg-white text-gray-900 rounded-bl-md border border-gray-200'
                    } ${msg.pending ? 'opacity-60' : ''}`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    <p
                      className={`text-[10px] mt-1 ${
                        msg.from === 'user' ? 'text-white/70' : 'text-gray-400'
                      }`}
                    >
                      {formatTime(msg.time)}
                      {msg.pending && ' · đang gửi...'}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Quick templates khi đã có tin nhắn */}
            {messages.length > 0 && messages[messages.length - 1]?.from === 'user' && (
              <div className="px-4 py-2 border-t bg-white flex gap-1.5 overflow-x-auto">
                {QUICK_TEMPLATES.slice(0, 3).map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    disabled={isSending}
                    onClick={() => sendMessage(tpl)}
                    className="shrink-0 px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded-full text-xs text-gray-700"
                  >
                    {tpl.length > 30 ? tpl.slice(0, 30) + '...' : tpl}
                  </button>
                ))}
              </div>
            )}

            {sendError && (
              <p role="alert" className="px-4 py-2 text-xs text-red-700 bg-red-50">{sendError}</p>
            )}
            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="px-3 py-2.5 border-t bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Nhập tin nhắn..."
                aria-label="Tin nhắn"
                enterKeyHint="send"
                disabled={isSending}
                className="min-w-0 flex-1 px-3 py-2 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/30 text-sm"
              />
              <Button
                type="submit"
                aria-label="Gửi tin nhắn"
                isDisabled={!draft.trim() || !activeConvId}
                isLoading={isSending}
                size="sm"
                className="shrink-0 bg-[#0A68FF] rounded-full !px-3 !py-2"
              >
                <Send size={16} />
              </Button>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
