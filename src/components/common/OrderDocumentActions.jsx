import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import Button from './Button';

export default function OrderDocumentActions({ order }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const exportDocument = async (action) => {
    const printWindow = action === 'print' ? window.open('', '_blank') : null;
    if (action === 'print' && !printWindow) {
      setError('Trình duyệt đang chặn cửa sổ in. Bạn có thể tải PDF để in.');
      return;
    }
    if (printWindow) {
      printWindow.opener = null;
      printWindow.document.title = 'Phiếu đặt chỗ VinTravel';
      printWindow.document.body.textContent = 'Đang tạo phiếu đặt chỗ…';
    }
    setBusy(action);
    setError('');
    try {
      const { buildOrderPdf } = await import('../../utils/orderPdf');
      const doc = await buildOrderPdf(order);
      if (printWindow) {
        if (printWindow.closed) return;
        doc.autoPrint({ variant: 'non-conform' });
        const url = doc.output('bloburl');
        printWindow.location.replace(url);
        const cleanup = window.setInterval(() => {
          if (!printWindow.closed) return;
          URL.revokeObjectURL(url);
          window.clearInterval(cleanup);
        }, 3000);
      } else {
        const code = String(order.orderCode || order.publicId || 'VinTravel').replace(/[^a-zA-Z0-9_-]/g, '-');
        doc.save(`VinTravel-${code}.pdf`);
      }
    } catch {
      printWindow?.close();
      setError('Không tạo được phiếu đặt chỗ. Vui lòng thử lại.');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="grid gap-2">
      <Button variant="outline" disabled={Boolean(busy)} isLoading={busy === 'download'} onClick={() => exportDocument('download')}>
        <Download size={16} className="mr-2" /> Tải phiếu PDF
      </Button>
      <Button variant="outline" disabled={Boolean(busy)} isLoading={busy === 'print'} onClick={() => exportDocument('print')}>
        <Printer size={16} className="mr-2" /> In phiếu đặt chỗ
      </Button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
