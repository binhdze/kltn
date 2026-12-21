import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, CheckCircle2, QrCode } from 'lucide-react';
import { Button } from '../../components/common';
import httpClient, { getData } from '../../services/httpClient';

const isCheckInCode = (code) => /^VT-[A-Za-z0-9_-]{22}$/.test(code);

export default function PartnerCheckIn() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [readFromPhoto, setReadFromPhoto] = useState(false);
  const video = useRef(null);

  useEffect(() => {
    if (!scanning) return;
    let active = true;
    let controls;
    let read = false;
    const preview = video.current;
    (async () => {
      try {
        const { BrowserQRCodeReader } = await import('@zxing/browser');
        if (!active) return;
        const reader = new BrowserQRCodeReader();
        controls = await reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, preview, (scan, _, current) => {
          const scanned = scan?.getText().trim();
          if (!active || read || !isCheckInCode(scanned)) return;
          read = true;
          current.stop();
          setCode(scanned);
          setResult(null);
          setScanning(false);
        });
        if (!active) controls.stop();
      } catch {
        if (active) {
          setError('Không mở được camera. Bạn có thể nhập mã từ điện thoại của khách.');
          setScanning(false);
        }
      }
    })();
    return () => {
      active = false;
      controls?.stop();
    };
  }, [scanning]);

  async function confirm(event) {
    event.preventDefault();
    if (!code.trim() || busy) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      setResult(await httpClient.post('/partner/check-in', { code: code.trim() }).then(getData));
    } catch (err) {
      setError(err?.normalized?.message || 'Không xác nhận được check-in.');
    } finally {
      setBusy(false);
    }
  }

  async function readImage(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || busy) return;
    setCode('');
    setReadFromPhoto(false);
    setResult(null);
    setScanning(false);
    if (file.size > 5 * 1024 * 1024) {
      setError('Ảnh QR cần nhỏ hơn 5 MB.');
      return;
    }
    setBusy(true);
    setError('');
    const image = URL.createObjectURL(file);
    try {
      const { BrowserQRCodeReader } = await import('@zxing/browser');
      const scan = await new BrowserQRCodeReader().decodeFromImageUrl(image);
      const scanned = scan.getText().trim();
      if (!isCheckInCode(scanned)) {
        setError('Ảnh này không chứa mã check-in VinTravel.');
        return;
      }
      setCode(scanned);
      setReadFromPhoto(true);
    } catch {
      setError('Không đọc được mã QR trong ảnh. Bạn có thể nhập mã bằng tay.');
    } finally {
      URL.revokeObjectURL(image);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Check-in khách</h1>
      <p className="text-sm text-gray-600">Quét mã khách mở trong chi tiết đơn đặt chỗ, sau đó xác nhận.</p>
      <section className="space-y-4 rounded-2xl border bg-white p-5">
        <Button variant="outline" disabled={busy} onClick={() => { setError(''); setReadFromPhoto(false); setScanning((value) => !value); }}>
          <Camera size={17} className="mr-2" /> {scanning ? 'Đóng camera' : 'Quét mã bằng camera'}
        </Button>
        {scanning && <video ref={video} muted playsInline className="aspect-video w-full rounded-lg bg-slate-900 object-cover" />}
        <label className="grid gap-1.5 text-sm font-semibold">
          Đọc từ ảnh QR
          <input type="file" accept="image/*" onChange={readImage} disabled={busy} className="text-sm font-normal" />
        </label>
        {readFromPhoto && !result && !error && <p role="status" className="text-sm text-green-700">Đã đọc mã check-in từ ảnh.</p>}
        <form onSubmit={confirm} className="space-y-3">
          <label className="grid gap-1.5 text-sm font-semibold">
            Mã check-in
            <input value={code} onChange={(event) => { setCode(event.target.value); setReadFromPhoto(false); setResult(null); setError(''); }}
              autoComplete="off" maxLength={80} placeholder="VT-…" className="rounded-lg border px-3 py-2 font-mono font-normal" />
          </label>
          <Button type="submit" isLoading={busy} disabled={!code.trim()}><QrCode size={17} className="mr-2" /> Xác nhận check-in</Button>
        </form>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {result && (
          <div className="space-y-1 rounded-xl bg-green-50 p-4 text-sm text-green-900" role="status">
            <p className="flex items-center gap-2 font-semibold"><CheckCircle2 size={18} /> {result.alreadyCheckedIn ? 'Đơn này đã check-in trước đó' : 'Check-in thành công'}</p>
            <p>{result.serviceName} · {result.orderCode}</p>
            <p>{new Date(result.checkedInAt).toLocaleString('vi-VN')}</p>
            <Link to={`/partner/bookings/${result.orderId}`} className="block pt-2 font-semibold underline">Xem chi tiết đơn</Link>
          </div>
        )}
      </section>
    </main>
  );
}
