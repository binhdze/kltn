import { jsPDF } from 'jspdf';
import fontUrl from '../assets/fonts/NotoSans-Regular.ttf?url';
import { cabinClassLabel, formatOrderDate, formatOrderMoney, orderStatusLabel, orderPaymentLabel, paymentMethodLabel } from './orderDisplay';

export async function buildOrderPdf(order) {
  const response = await fetch(fontUrl);
  if (!response.ok) throw new Error('Không tải được phông chữ cho phiếu đặt chỗ.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  }

  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true, putOnlyUsedFonts: true });
  doc.addFileToVFS('NotoSans-Regular.ttf', btoa(binary));
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
  doc.setFont('NotoSans');
  doc.setProperties({ title: 'Phiếu đặt chỗ VinTravel' });

  let y = 52;
  const wrap = (text, width) => doc.splitTextToSize(String(text).normalize('NFC'), width);
  const ensureSpace = (height) => {
    if (y + height > 279) {
      doc.addPage();
      y = 21;
    }
  };
  const section = (title) => {
    ensureSpace(26);
    doc.setFillColor(239, 246, 255);
    doc.roundedRect(16, y, 178, 9, 2, 2, 'F');
    doc.setFontSize(12);
    doc.setTextColor(29, 78, 162);
    doc.text(title, 20, y + 6);
    y += 14;
  };
  const row = (label, value) => {
    if (value == null || value === '') return;
    doc.setFontSize(10);
    let first = true;
    for (const line of wrap(value, 120)) {
      ensureSpace(6);
      if (first) {
        doc.setTextColor(71, 85, 105);
        doc.text(label, 20, y);
        first = false;
      }
      doc.setTextColor(15, 23, 42);
      doc.text(line, 72, y);
      y += 5.2;
    }
    y += 2.3;
  };
  const money = (label, value) => {
    if (value != null) row(label, formatOrderMoney(value));
  };

  doc.setFillColor(20, 60, 132);
  doc.rect(0, 0, 210, 41, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text('VinTravel', 16, 14);
  doc.setFontSize(22);
  doc.text('PHIẾU ĐẶT CHỖ', 16, 30);

  section('Thông tin đơn');
  row('Mã đơn', order.orderCode || order.publicId);
  row('Ngày đặt', formatOrderDate(order.createdAt));
  row('Trạng thái đơn', orderStatusLabel(order.status));
  row('Thanh toán', orderPaymentLabel(order));

  section('Thông tin khách hàng');
  row('Họ tên', order.guestName || order.userName);
  row('Email', order.guestEmail || order.userEmail);
  row('Điện thoại', order.guestPhone || order.userPhone);
  row('Địa chỉ', order.guestAddress);

  section('Dịch vụ');
  row('Tên dịch vụ', order.serviceName);
  row('Đối tác', order.partnerName);
  row('Loại phòng', order.roomType);
  row('Hạng vé', cabinClassLabel(order.cabinClass || order.cabin_class));
  row('Nhận phòng', formatOrderDate(order.checkIn));
  row('Trả phòng', formatOrderDate(order.checkOut));
  row('Ngày sử dụng', formatOrderDate(order.serviceDate));
  row(order.checkIn ? 'Số phòng' : 'Số lượng', order.quantity);
  if (order.nights > 0) row('Số đêm', order.nights);
  if (order.guestsCount > 0) row('Số khách', order.guestsCount);

  section('Chi tiết thanh toán');
  row('Phương thức', paymentMethodLabel(order.paymentMethod));
  money(order.checkIn ? 'Bình quân / đêm' : 'Đơn giá', order.unitPrice);
  money('Tạm tính', order.subtotal);
  if (order.discountAmount > 0) {
    money('Giảm giá', order.discountAmount);
    row('Mã giảm giá', order.voucherCode);
  }
  money('Tổng giá trị đơn', order.totalPrice);
  row('Thời điểm thanh toán', formatOrderDate(order.paidAt));

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.line(16, 284, 194, 284);
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('VinTravel · Phiếu tra cứu đặt chỗ', 16, 290);
    doc.text(`${page} / ${pageCount}`, 194, 290, { align: 'right' });
  }
  return doc;
}
