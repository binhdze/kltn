import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle, CircleAlert, Clock, Loader2 } from 'lucide-react';
import OrderDocumentActions from '../../components/common/OrderDocumentActions';
import { bookingService } from '../../services/api';
import { formatOrderMoney, orderStatusLabel, orderPaymentLabel } from '../../utils/orderDisplay';

export default function OrderSuccessPage() {
  const { orderId } = useParams();
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    bookingService.getOrder(orderId)
      .then((order) => {
        if (!order?.publicId) throw new Error('Không tìm thấy đơn đặt chỗ.');
        if (active) setResult({ orderId, attempt, order });
      })
      .catch((error) => {
        if (active) setResult({ orderId, attempt, error: error?.normalized?.message || error.message || 'Không thể tải đơn đặt chỗ.' });
      });
    return () => { active = false; };
  }, [orderId, attempt]);

  const current = result?.orderId === orderId && result?.attempt === attempt ? result : null;
  const order = current?.order;
  const confirmed = ['confirmed', 'upcoming', 'completion_requested', 'completed'].includes(order?.status);
  const cancelled = order?.status === 'cancelled';
  const Icon = cancelled ? CircleAlert : confirmed ? CheckCircle : Clock;

  return (
    <main className="min-h-[60vh] bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-xl space-y-4 rounded-2xl border bg-white p-6 sm:p-8">
        {!current ? (
          <p role="status" className="flex items-center gap-2 text-gray-600"><Loader2 className="animate-spin" size={18} /> Đang tải đơn đặt chỗ…</p>
        ) : current.error ? (
          <>
            <h1 className="text-xl font-bold">Không mở được đơn đặt chỗ</h1>
            <p role="alert" className="text-gray-600">{current.error}</p>
            <button type="button" onClick={() => setAttempt((value) => value + 1)} className="font-semibold text-blue-700">Thử lại</button>
          </>
        ) : (
          <>
            <Icon className={cancelled ? 'text-red-600' : confirmed ? 'text-green-600' : 'text-blue-600'} size={40} />
            <h1 className="text-2xl font-bold">
              {cancelled ? 'Đơn đặt chỗ đã hủy' : confirmed ? 'Đơn đặt chỗ đã được xác nhận' : 'Đã tạo đơn đặt chỗ'}
            </h1>
            <div className="rounded-xl bg-gray-50 p-4">
              <p className="font-semibold">{order.serviceName}</p>
              <dl className="mt-3 space-y-2 text-sm">
                {[
                  ['Mã đơn', order.orderCode || order.publicId],
                  ['Trạng thái', orderStatusLabel(order.status)],
                  ['Thanh toán', orderPaymentLabel(order)],
                  ['Tổng giá trị đơn', formatOrderMoney(order.totalPrice)],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-wrap justify-between gap-x-3"><dt className="text-gray-600">{label}</dt><dd className="break-all">{value}</dd></div>
                ))}
              </dl>
            </div>
            <OrderDocumentActions order={order} />
            <Link to={`/orders/${order.publicId}`} className="block rounded-lg bg-blue-600 px-4 py-2 text-center font-semibold text-white hover:bg-blue-700">Xem chi tiết đơn</Link>
          </>
        )}
        <Link to="/orders" className="block text-center text-sm font-semibold text-blue-700">Đơn đặt chỗ của tôi</Link>
      </div>
    </main>
  );
}
