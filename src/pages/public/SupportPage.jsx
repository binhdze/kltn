import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { publicService } from '../../services/api';

export default function SupportPage() {
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState('');
  const load = async () => { const r = await publicService.getTickets(); if (r.success) setTickets(r.data); else setMessage(r.error); };
  useEffect(() => { if (isAuthenticated) load(); }, [isAuthenticated]);
  const field = 'block w-full border border-gray-300 rounded-lg px-3 py-2 mt-2';
  const status = {open:'Mới tiếp nhận',in_progress:'Đang xử lý',resolved:'Đã giải quyết',closed:'Đã đóng'};
  return <main className="max-w-6xl mx-auto px-4 py-10">
    <h1 className="text-3xl font-bold mb-6">Trung tâm hỗ trợ</h1>
    <div role="status" className="text-blue-700 mb-4">{message}</div>
    {!isAuthenticated ? <Link className="text-blue-600 underline" to="/login?redirect=%2Fsupport">Đăng nhập để gửi và theo dõi yêu cầu</Link> :
    <div className="grid md:grid-cols-2 gap-10">
      <form onSubmit={async e => {
        e.preventDefault(); const form = e.currentTarget; setBusy(true); setMessage('');
        try {
          const body = Object.fromEntries(new FormData(form));
          const r = await publicService.createTicket({...body,senderEmail:user?.email});
          if (!r.success) throw new Error(r.error);
          setSelected(r.data); form.reset(); setMessage('Đã gửi yêu cầu hỗ trợ.'); await load();
        } catch (err) { setMessage(err.message); } finally { setBusy(false); }
      }}>
        <h2 className="text-xl font-semibold mb-4">Gửi yêu cầu</h2>
        <label className="block mb-4">Tiêu đề<input name="subject" required maxLength={255} className={field}/></label>
        <label className="block mb-4">Chủ đề<select name="category" className={field}><option value="booking">Đặt chỗ</option><option value="payment">Thanh toán</option><option value="account">Tài khoản</option><option value="other">Khác</option></select></label>
        <label className="block mb-4">N"i dung<textarea name="body" required maxLength={10000} rows={5} className={field}/></label>
        <button disabled={busy} className="bg-blue-600 text-white px-5 py-3 rounded-lg disabled:opacity-50">{busy?'Đang gửi...':'Gửi yêu cầu'}</button>
      </form>
      <section><h2 className="text-xl font-semibold mb-4">Yêu cầu của tôi</h2>
        {!tickets.length && <p className="text-[var(--color-text-tertiary)]">Bạn chưa gửi yêu cầu nào.</p>}
        {tickets.map(({ticket:t}) => <button key={t.publicId} className="block w-full text-left border-b py-3" onClick={async () => {
          const r = await publicService.getTicket(t.publicId); if (r.success) setSelected(r.data); else setMessage(r.error);
        }}><strong>{t.subject}</strong><span className="block text-sm text-[var(--color-text-tertiary)]">{status[t.status] || t.status}</span></button>)}
        {selected && <div className="mt-6 border-t pt-4"><h3 className="font-semibold mb-3">{selected.ticket.subject}</h3>
          {selected.messages.map(m => <div key={m.id} className="mb-3 bg-white p-3 border-l-2 border-blue-300"><p className="text-xs text-[var(--color-text-tertiary)]">{m.senderType === 'admin' ? 'Nhân viên hỗ trợ' : 'Bạn'}</p><p className="whitespace-pre-wrap break-words">{m.body}</p></div>)}
          <form onSubmit={async e => { e.preventDefault(); setBusy(true); try {
            const r = await publicService.replyTicket(selected.ticket.publicId, reply);
            if (r.success) {setSelected(r.data);setReply('');await load();} else setMessage(r.error);
          } finally {setBusy(false);} }}>
            <label>Phản hồi<textarea required maxLength={10000} value={reply} onChange={e=>setReply(e.target.value)} className={field}/></label>
            <button disabled={busy} className="mt-3 text-blue-600 font-semibold">Gửi phản hồi</button>
          </form>
        </div>}
      </section>
    </div>}
  </main>;
}
