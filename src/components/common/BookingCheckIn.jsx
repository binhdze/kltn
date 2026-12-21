import { useState } from 'react';
import { QrCode } from 'lucide-react';
import Button from './Button';
import httpClient, { getData } from '../../services/httpClient';

export default function BookingCheckIn({ order }) {
  const [pass, setPass] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  if (order.paymentStatus !== 'paid' || !['confirmed', 'upcoming', 'completion_requested', 'completed'].includes(order.status)) return null;

  async function getPass() {
    setLoading(true);
    setError('');
    try {
      setPass(await httpClient.post(`/orders/${order.publicId}/check-in/pass`).then(getData));
    } catch (err) {
      setError(err?.normalized?.message || 'Chưa mở được mã check-in.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-blue-100 bg-blue-50 p-3">
      <Button variant="outline" isLoading={loading} className="w-full bg-white" onClick={getPass}>
        <QrCode size={17} className="mr-2" />{pass?.qrImage ? 'Tạo mã check-in mới' : 'Mở mã check-in'}
      </Button>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {pass?.checkedInAt && <p className="mt-2 text-sm font-medium text-green-700">Đã check-in lúc {new Date(pass.checkedInAt).toLocaleString('vi-VN')}</p>}
      {pass?.qrImage && (
        <div className="mt-3 text-center">
          <img className="mx-auto w-full max-w-48 rounded-lg" src={pass.qrImage} alt="Mã QR check-in" />
          <p className="mt-2 break-all font-mono text-xs">{pass.code}</p>
          <p className="mt-1 text-xs text-gray-600">Đưa mã này cho đối tác. Mã có hiệu lực đến {new Date(pass.expiresAt).toLocaleTimeString('vi-VN')}.</p>
        </div>
      )}
    </section>
  );
}
