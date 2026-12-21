import { useEffect, useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import { Button } from '../../components/common';
import httpClient, { getData } from '../../services/httpClient';
import { formatOrderDate, formatOrderMoney } from '../../utils/orderDisplay';

function localDay(offset = 0) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' })
    .format(new Date(Date.now() + offset * 86400000));
}

export default function RoomCalendar({ room, onClose }) {
  const [from, setFrom] = useState(localDay);
  const [to, setTo] = useState(() => localDay(14));
  const [rows, setRows] = useState(null);
  const [capacity, setCapacity] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const endpoint = `/partner/rooms/${room.id}/calendar`;
  const validRange = from >= localDay() && to > from && (Date.parse(to) - Date.parse(from)) / 86400000 <= 180;

  useEffect(() => {
    setRows(null);
    setError('');
    setNotice('');
    if (!validRange) return;
    let active = true;
    httpClient.get(endpoint, { params: { from, to } }).then(getData)
      .then((value) => { if (active) setRows(value); })
      .catch((err) => { if (active) setError(err?.normalized?.message || 'Không tải được lịch phòng.'); });
    return () => { active = false; };
  }, [endpoint, from, to, validRange]);

  function chooseDay(day) {
    setFrom(day.date);
    setTo(new Date(Date.parse(day.date) + 86400000).toISOString().slice(0, 10));
    setCapacity(day.capacityOverride ?? '');
    setPrice(day.priceOverride ?? '');
  }

  async function update(event) {
    event.preventDefault();
    if (busy || !validRange) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      setRows(await httpClient.put(endpoint, {
        from, to, capacity: capacity === '' ? null : Number(capacity),
        nightlyPrice: price === '' ? null : Number(price),
      }).then(getData));
      setNotice('Đã cập nhật lịch phòng.');
    } catch (err) {
      setError(err?.normalized?.message || 'Không lưu được lịch phòng.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="my-5 space-y-4 rounded-2xl border bg-white p-5" aria-label="Lịch tồn phòng">
      <header className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold"><CalendarDays size={20} className="text-blue-700" /> Lịch phòng {room.roomType}</h2>
        <button type="button" onClick={onClose} aria-label="Đóng lịch phòng" className="rounded p-2 hover:bg-slate-100"><X size={20} /></button>
      </header>
      <form onSubmit={update} className="space-y-3">
        <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ['Từ đêm', 'date', from, setFrom, localDay(), undefined],
            ['Đến trước ngày', 'date', to, setTo, from, undefined],
            ['Số phòng mở bán', 'number', capacity, setCapacity, 0, room.available],
            ['Giá theo đêm (₫)', 'number', price, setPrice, 1, 1000000000],
          ].map(([label, type, value, setter, min, max]) => (
            <label key={label} className="grid gap-1 text-sm font-semibold">
              {label}
              <input type={type} min={min} max={max} value={value} onChange={(event) => setter(event.target.value)}
                placeholder={type === 'number' ? 'Theo cấu hình phòng' : undefined}
                className="min-w-0 rounded-lg border px-3 py-2 font-normal" />
            </label>
          ))}
        </fieldset>
        <p className="text-sm text-gray-600">Đặt số phòng mở bán bằng 0 để khóa ngày. Ô để trống áp dụng cấu hình phòng mặc định.</p>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={!validRange || busy} isLoading={busy}>Lưu lịch phòng</Button>
          <button type="button" className="text-sm font-semibold text-blue-700" disabled={busy}
            onClick={() => { setFrom(localDay()); setTo(localDay(14)); setCapacity(''); setPrice(''); }}>Xem 14 đêm tới</button>
        </div>
      </form>
      {!validRange && <p className="text-sm text-red-700">Chọn khoảng thời gian từ 1 đến 180 đêm tính từ hôm nay.</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
      {validRange && !rows && !error && <p role="status" className="text-sm text-gray-600">Đang tải lịch…</p>}
      {rows && (
        <div className="max-h-80 overflow-auto rounded-xl border">
          <table className="w-full min-w-[460px] text-left text-sm">
            <thead className="sticky top-0 bg-slate-50"><tr>
              {['Đêm', 'Mở bán', 'Đã giữ', 'Còn lại', 'Giá mỗi đêm'].map((label) => <th key={label} className="px-3 py-2">{label}</th>)}
            </tr></thead>
            <tbody className="divide-y">
              {rows.map((day) => (
                <tr key={day.date} className={day.capacity === 0 ? 'bg-slate-50 text-gray-500' : ''}>
                  <th scope="row" className="px-3 py-2">
                    <button type="button" disabled={busy} onClick={() => chooseDay(day)} className="font-semibold text-blue-700 underline">{formatOrderDate(day.date)}</button>
                  </th>
                  <td className="px-3 py-2">{day.capacity === 0 ? 'Đã đóng' : day.capacity}</td>
                  <td className="px-3 py-2">{day.reserved}</td>
                  <td className="px-3 py-2">{day.remaining}</td>
                  <td className="px-3 py-2">{formatOrderMoney(day.nightlyPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
