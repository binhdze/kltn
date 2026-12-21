import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { hotelService } from '../../services/api';

const toKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const fromKey = (value) => new Date(`${value}T12:00:00`);

const addDays = (date, amount) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + amount);
  return copy;
};

const monthLabel = (date) => new Intl.DateTimeFormat('vi-VN', {
  month: 'long',
  year: 'numeric',
}).format(date);

export default function HotelAvailabilityCalendar({
  serviceId,
  roomId,
  quantity = 1,
  checkIn,
  checkOut,
  onChange,
}) {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [availability, setAvailability] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!serviceId || !roomId) {
      setAvailability({});
      return undefined;
    }
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError('');
      const from = toKey(today);
      const to = toKey(addDays(today, 180));
      const result = await hotelService.getRoomAvailability(serviceId, roomId, from, to);
      if (!active) return;
      setIsLoading(false);
      if (!result.success) {
        setError(result.error || 'Không tải được lịch phòng.');
        setAvailability({});
        return;
      }
      setAvailability(Object.fromEntries((result.data.days || []).map((day) => [day.date, day])));
    };
    load();
    return () => { active = false; };
  }, [roomId, serviceId, today]);

  const cells = useMemo(() => {
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const start = addDays(firstDay, -mondayOffset);
    return Array.from({ length: 42 }, (_, index) => addDays(start, index));
  }, [month]);

  const maxMonth = new Date(today.getFullYear(), today.getMonth() + 5, 1);
  const canGoBack = month > new Date(today.getFullYear(), today.getMonth(), 1);
  const canGoForward = month < maxMonth;

  const dateUnavailable = (date) => {
    const key = toKey(date);
    const day = availability[key];
    if (date < today) return true;
    if (!checkIn || checkOut || key <= checkIn) return !day || day.remaining < quantity;
    if (date > addDays(today, 180)) return true;
    for (let cursor = fromKey(checkIn); toKey(cursor) < key; cursor = addDays(cursor, 1)) {
      const current = availability[toKey(cursor)];
      if (!current || current.remaining < quantity) return true;
    }
    return false;
  };

  const selectDate = (date) => {
    const key = toKey(date);
    if (dateUnavailable(date)) return;

    if (!checkIn || checkOut || key <= checkIn) {
      onChange(key, '');
      return;
    }

    setError('');
    onChange(checkIn, key);
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Tháng trước" disabled={!canGoBack}
          onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
          className="grid h-8 w-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100 disabled:opacity-30">
          <ChevronLeft size={18} />
        </button>
        <strong className="text-sm capitalize text-gray-900">{monthLabel(month)}</strong>
        <button type="button" aria-label="Tháng sau" disabled={!canGoForward}
          onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
          className="grid h-8 w-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100 disabled:opacity-30">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-gray-500">
        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label) => <span key={label}>{label}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((date) => {
          const key = toKey(date);
          const day = availability[key];
          const outside = date.getMonth() !== month.getMonth();
          const needsRoom = !roomId;
          const unavailable = dateUnavailable(date);
          const choosingCheckout = checkIn && !checkOut && key > checkIn;
          const inRange = checkIn && checkOut && key >= checkIn && key < checkOut;
          const selected = key === checkIn || key === checkOut;
          return (
            <button key={key} type="button" onClick={() => selectDate(date)}
              disabled={outside || needsRoom || unavailable || isLoading}
              title={day ? (unavailable ? 'Không còn đủ phòng trong khoảng chọn' : choosingCheckout
                ? 'Chọn làm ngày trả phòng'
                : `Còn ${day.remaining} phòng${day.nightlyPrice == null ? '' : ' · ' + day.nightlyPrice.toLocaleString('vi-VN') + ' ₫/đêm'}`) : ''}
              className={`relative h-10 rounded-md text-xs transition-colors ${outside ? 'invisible' : ''} ${
                needsRoom ? 'cursor-not-allowed bg-gray-50 text-gray-300'
                  : unavailable ? 'cursor-not-allowed bg-gray-100 text-gray-300 line-through'
                    : selected ? 'bg-[var(--color-brand)] font-bold text-white'
                      : inRange ? 'bg-blue-100 text-blue-800' : 'text-gray-700 hover:bg-blue-50'
              }`}>
              <span>{date.getDate()}</span>
              {!unavailable && day && (
                <span className={`block text-[8px] ${selected ? 'text-blue-100' : 'text-green-600'}`}>
                  {choosingCheckout ? 'Trả phòng' : `${day.remaining} phòng`}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-3 text-[10px] text-gray-500">
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-sm bg-gray-100" /> Hết phòng</span>
        <span className="flex items-center gap-1"><i className="h-3 w-3 rounded-sm bg-blue-100" /> Khoảng đã chọn</span>
        {isLoading && <span className="ml-auto flex items-center gap-1"><Loader2 size={12} className="animate-spin" /> Đang tải lịch</span>}
      </div>
      {!roomId && <p className="mt-2 text-xs text-amber-600">Vui lòng chọn loại phòng trước khi chọn ngày.</p>}
      {error && <p role="alert" className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
