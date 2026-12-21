import { useEffect, useState } from 'react';
import { BedDouble, CircleX, Download, ShoppingBag, Wallet } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '../../components/common';
import { partnerService } from '../../services/api';
import { formatOrderDate, formatOrderMoney } from '../../utils/orderDisplay';

const number = new Intl.NumberFormat('vi-VN');
const compact = new Intl.NumberFormat('vi-VN', { notation: 'compact' });
const percentage = new Intl.NumberFormat('vi-VN', { style: 'percent', maximumFractionDigits: 1 });
const shortDate = (date) => formatOrderDate(date).slice(0, 5);

function downloadReport(report) {
  const rows = [
    ['Ngày', 'Doanh thu (VND)', 'Đơn tạo mới', 'Đơn hủy trong nhóm tạo mới'],
    ...report.daily.map((day) => [day.date, day.revenue, day.orders, day.cancelled]),
  ];
  const csv = '\uFEFF' + rows.map((row) => row.join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `VinTravel-doanh-thu-${report.from}-${report.through}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PartnerAnalytics() {
  const [days, setDays] = useState(30);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    partnerService.getAnalytics(days).then((response) => {
      if (!active) return;
      if (response.success && response.data?.daily) setResult({ days, attempt, report: response.data });
      else setResult({ days, attempt, error: response.error || 'Không tải được báo cáo.' });
    });
    return () => { active = false; };
  }, [days, attempt]);

  const current = result?.days === days && result?.attempt === attempt ? result : null;
  const report = current?.report;
  const cards = report ? [
    { label: 'Doanh thu đã thanh toán', value: formatOrderMoney(report.revenue), detail: 'Theo ngày thanh toán, đã loại đơn hoàn tiền.', Icon: Wallet },
    { label: 'Đơn đặt mới', value: number.format(report.orders), detail: 'Theo ngày tạo đơn.', Icon: ShoppingBag },
    { label: 'Tỷ lệ hủy', value: report.orders ? percentage.format(report.cancelled / report.orders) : '—', detail: `${number.format(report.cancelled)} trong ${number.format(report.orders)} đơn tạo trong kỳ.`, Icon: CircleX },
    { label: 'Công suất phòng ước tính', value: report.capacityNights ? percentage.format(report.bookedNights / report.capacityNights) : '—',
      detail: report.capacityNights ? `${number.format(report.bookedNights)} / ${number.format(report.capacityNights)} đêm phòng.` : 'Chưa có tồn phòng đang mở bán.', Icon: BedDouble },
  ] : [];

  return (
    <main className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Báo cáo hiệu suất</h1>
          {report && <p className="mt-1 text-sm text-gray-600">Từ {formatOrderDate(report.from)} đến {formatOrderDate(report.through)}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Khoảng thời gian" value={days} onChange={(event) => setDays(Number(event.target.value))} className="rounded-lg border bg-white px-3 py-2.5 text-sm">
            {[7, 30, 90].map((period) => <option key={period} value={period}>{period} ngày gần đây</option>)}
          </select>
          <Button variant="outline" disabled={!report} onClick={() => downloadReport(report)}><Download size={16} className="mr-2" /> Tải CSV</Button>
        </div>
      </header>

      {!current && <p role="status" className="rounded-xl border bg-white p-6 text-gray-600">Đang tải báo cáo…</p>}
      {current?.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p role="alert" className="mb-3 text-red-700">{current.error}</p>
          <Button variant="outline" onClick={() => setAttempt((value) => value + 1)}>Thử lại</Button>
        </div>
      )}

      {report && (
        <>
          <section aria-label="Chỉ số hiệu suất" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(({ label, value, detail, Icon }) => (
              <div key={label} className="min-w-0 rounded-xl border bg-white p-4">
                <Icon size={20} className="mb-2 text-blue-700" />
                <p className="text-sm font-medium text-gray-600">{label}</p>
                <p className="mt-1 break-words text-2xl font-bold text-gray-900">{value}</p>
                <p className="mt-1 text-xs text-gray-500">{detail}</p>
              </div>
            ))}
          </section>
          <section className="min-w-0 rounded-xl border bg-white p-4 sm:p-6">
            <h2 className="mb-4 font-semibold">Doanh thu theo ngày</h2>
            {report.revenue > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart data={report.daily}>
                    <CartesianGrid vertical={false} stroke="#e5e7eb" />
                    <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11 }} minTickGap={24} />
                    <YAxis tickFormatter={(value) => compact.format(value)} tick={{ fontSize: 11 }} width={58} />
                    <Tooltip labelFormatter={formatOrderDate} formatter={(value) => [formatOrderMoney(value), 'Doanh thu']} />
                    <Area type="linear" dataKey="revenue" stroke="#1d4ed8" strokeWidth={2} fill="#dbeafe" isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="py-8 text-center text-sm text-gray-600">Chưa có doanh thu đã thanh toán trong kỳ.</p>}
          </section>
          <section className="rounded-xl border bg-white p-4 sm:p-6">
            <h2 className="mb-4 font-semibold">Hiệu suất theo dịch vụ</h2>
            {report.services.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-sm">
                  <thead className="border-b text-gray-600">
                    <tr><th className="py-2 pr-3">Dịch vụ</th><th className="py-2 pr-3 text-right">Đơn mới</th><th className="py-2 pr-3 text-right">Đơn hủy</th><th className="py-2 text-right">Doanh thu</th></tr>
                  </thead>
                  <tbody className="divide-y">
                    {report.services.map((service) => (
                      <tr key={service.serviceId}>
                        <th scope="row" className="py-3 pr-3 font-medium">{service.name || `Dịch vụ #${service.serviceId}`}</th>
                        <td className="py-3 pr-3 text-right">{number.format(service.orders)}</td>
                        <td className="py-3 pr-3 text-right">{number.format(service.cancelled)}</td>
                        <td className="py-3 text-right">{formatOrderMoney(service.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="py-5 text-sm text-gray-600">Chưa có đơn mới hoặc khoản thanh toán trong kỳ.</p>}
          </section>
          <p className="text-sm text-gray-600">Công suất ước tính lấy số đêm từ các đơn đã xác nhận hoặc hoàn thành trong kỳ, chia cho tồn phòng đang mở bán hiện tại nhân số ngày trong kỳ.</p>
        </>
      )}
    </main>
  );
}
