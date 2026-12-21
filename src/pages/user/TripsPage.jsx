import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, MapPin, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/common';
import { tripService } from '../../services/tripService';

const fieldClass = 'min-w-0 rounded-lg border bg-white px-3 py-2 text-sm';

export default function TripsPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [plans, setPlans] = useState(null);
  const [trip, setTrip] = useState(null);
  const [orders, setOrders] = useState([]);
  const [title, setTitle] = useState('');
  const [stopTitle, setStopTitle] = useState('');
  const [day, setDay] = useState('1');
  const [orderId, setOrderId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setError('');
    const request = tripId ? tripService.get(tripId) : tripService.list();
    request.then((value) => {
      if (!active) return;
      if (tripId) {
        setTrip(value);
        setTitle(value.title);
      } else {
        setPlans(value);
        setTitle('');
      }
    }).catch((err) => { if (active) setError(err?.normalized?.message || 'Không tải được lịch trình.'); });
    if (tripId) tripService.orders().then((value) => {
      if (active) setOrders((Array.isArray(value) ? value : value?.data || []).filter((order) => order.status !== 'cancelled'));
    }).catch(() => {});
    return () => { active = false; };
  }, [tripId]);

  async function change(action) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err?.normalized?.message || 'Không lưu được thay đổi.');
    } finally {
      setBusy(false);
    }
  }

  const current = trip?.publicId === tripId ? trip : null;
  const days = [...new Set(current?.stops.map((stop) => stop.dayNumber))];
  return (
    <main className="mx-auto min-h-[64vh] max-w-4xl space-y-5 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><CalendarDays className="text-blue-700" size={24} /> Lịch trình của tôi</h1>
        {tripId && <Link to="/trips" className="text-sm font-semibold text-blue-700">Tất cả lịch trình</Link>}
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {!tripId ? (
        <>
          <form className="flex flex-wrap gap-3" onSubmit={(event) => {
            event.preventDefault();
            if (title.trim()) change(async () => {
              const created = await tripService.create({ title: title.trim() });
              navigate(`/trips/${created.publicId}`);
            });
          }}>
            <input aria-label="Tên lịch trình mới" placeholder="Ví dụ: Cuối tuần ở Nha Trang" required maxLength={120}
              value={title} onChange={(event) => setTitle(event.target.value)} className={fieldClass + ' flex-1'} />
            <Button type="submit" disabled={busy || !title.trim()}><Plus size={17} className="mr-1" />Tạo lịch trình</Button>
          </form>
          {!plans && !error && <p role="status">Đang tải lịch trình…</p>}
          {plans?.length === 0 && <p className="rounded-xl border bg-white p-5 text-sm text-gray-600">Tạo lịch trình mới hoặc lưu gợi ý từ trợ lý AI.</p>}
          <ul className="grid gap-3 sm:grid-cols-2">
            {plans?.map((plan) => <li key={plan.publicId}><Link to={`/trips/${plan.publicId}`} className="block rounded-xl border bg-white p-4 font-semibold text-blue-700 hover:border-blue-300">{plan.title}</Link></li>)}
          </ul>
        </>
      ) : current ? (
        <>
          <form className="flex flex-wrap gap-2" onSubmit={(event) => {
            event.preventDefault();
            if (title.trim()) change(async () => setTrip(await tripService.rename(tripId, title.trim())));
          }}>
            <input aria-label="Tên lịch trình" value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} className={fieldClass + ' flex-1 font-semibold'} />
            <Button type="submit" variant="outline" disabled={busy || !title.trim() || title.trim() === current.title}>Lưu tên</Button>
          </form>
          <form className="space-y-3 rounded-xl border bg-white p-4" onSubmit={(event) => {
            event.preventDefault();
            change(async () => {
              setTrip(await tripService.add(tripId, { dayNumber: Number(day), title: stopTitle.trim(), orderId: orderId || null }));
              setStopTitle('');
              setOrderId('');
            });
          }}>
            <h2 className="font-semibold">Thêm hoạt động hoặc đơn đặt chỗ</h2>
            <div className="grid gap-3 sm:grid-cols-[90px_1fr]">
              <label className="grid gap-1 text-sm">Ngày thứ<input type="number" required min={1} max={30} value={day} onChange={(event) => setDay(event.target.value)} className={fieldClass} /></label>
              <label className="grid gap-1 text-sm">Đơn đặt chỗ<select value={orderId} onChange={(event) => setOrderId(event.target.value)} className={fieldClass}>
                <option value="">Hoạt động tự nhập</option>
                {orders.map((order) => <option key={order.publicId} value={order.publicId}>{order.serviceName} · {order.orderCode}</option>)}
              </select></label>
            </div>
            {!orderId && <input aria-label="Tên hoạt động" placeholder="Ví dụ: Dạo bờ biển buổi sáng" required maxLength={650}
              value={stopTitle} onChange={(event) => setStopTitle(event.target.value)} className={fieldClass + ' w-full'} />}
            <Button type="submit" disabled={busy || (!orderId && !stopTitle.trim())}>Thêm vào lịch</Button>
          </form>
          {days.map((number) => (
            <section key={number} className="overflow-hidden rounded-xl border bg-white">
              <h2 className="border-b bg-blue-50 px-4 py-3 font-semibold text-blue-900">Ngày {number}</h2>
              <ul className="divide-y">
                {current.stops.filter((stop) => stop.dayNumber === number).map((stop) => (
                  <li key={stop.key} className="flex gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-line break-words text-sm">{stop.title}</p>
                      <div className="mt-1 flex flex-wrap gap-3 text-sm text-blue-700">
                        {stop.orderPublicId && <Link to={`/orders/${stop.orderPublicId}`}>Xem đơn đặt chỗ</Link>}
                        {stop.latitude != null && stop.longitude != null && (
                          <a href={`https://www.google.com/maps/dir/?api=1&destination=${stop.latitude},${stop.longitude}`}
                            target="_blank" rel="noreferrer" className="flex items-center gap-1"><MapPin size={14} /> Chỉ đường</a>
                        )}
                      </div>
                    </div>
                    <button type="button" disabled={busy} className="rounded p-2 text-gray-500 hover:bg-red-50 hover:text-red-700"
                      aria-label="Xóa hoạt động" onClick={() => change(async () => setTrip(await tripService.removeStop(tripId, stop.key)))}><Trash2 size={16} /></button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <button type="button" disabled={busy} className="text-sm font-semibold text-red-700" onClick={() => {
            if (window.confirm('Xóa lịch trình này?')) change(async () => { await tripService.remove(tripId); navigate('/trips'); });
          }}>Xóa lịch trình</button>
        </>
      ) : !error && <p role="status">Đang tải lịch trình…</p>}
    </main>
  );
}
