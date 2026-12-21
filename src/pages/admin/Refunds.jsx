import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Search, DollarSign, Clock, CheckCircle2, X, RefreshCw,
  AlertCircle, Eye, FileText, TrendingUp, Filter, ChevronDown, User,
} from 'lucide-react';
import {
  PageHeader, Button, Modal, ConfirmDialog, EmptyState, StatCard, StatusBadge,
} from '../../components/common';
import { adminService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const STATUS_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ xử lý' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'rejected', label: 'Từ chối' },
  { key: 'completed', label: 'Hoàn tất' },
];

const STATUS_LABELS = {
  pending: 'Chờ xử lý',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
  completed: 'Hoàn tất',
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(
    value || 0
  );

export default function AdminRefunds() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [refunds, setRefunds] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    completed: 0,
    totalAmount: 0,
    pendingAmount: 0,
  });
  const [statusTab, setStatusTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewing, setViewing] = useState(null);
  const [confirm, setConfirm] = useState(null); // {type, refund, status?, note?}
  const [noteText, setNoteText] = useState('');

  const fetchRefunds = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getRefunds({ status: statusTab, search: searchTerm });
      if (res.success) {
        setRefunds(res.data.refunds || []);
        setStats(res.data.stats || stats);
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Không tải được danh sách hoàn tiền' }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchRefunds, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusTab]);

  useEffect(() => {
    const t = setTimeout(fetchRefunds, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const handleUpdateStatus = async (refund, status, note = '') => {
    const res = await adminService.updateRefundStatus(refund.publicId || refund.id, status, note);
    if (res.success) {
      dispatch(
        showToast({
          type: 'success',
          message:
            status === 'approved'
              ? 'Đã duyệt hoàn tiền'
              : status === 'rejected'
              ? 'Đã từ chối hoàn tiền'
              : status === 'completed'
              ? 'Đã hoàn tất hoàn tiền'
              : 'Cập nhật thành công',
        })
      );
      // Refresh data
      fetchRefunds();
      setViewing(null);
    } else {
      dispatch(showToast({ type: 'error', message: 'Cập nhật thất bại' }));
    }
    setConfirm(null);
    setNoteText('');
  };

  const handleComplete = (refund) => {
    setConfirm({ type: 'complete', refund });
    setNoteText('Đã hoàn tiền qua cổng thanh toán');
    setViewing(null);
  };

  const counts = {
    all: stats.total,
    pending: stats.pending,
    approved: stats.approved,
    rejected: stats.rejected,
    completed: stats.completed,
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Trung tâm hoàn tiền"
        subtitle={`${stats.total} yêu cầu · ${formatCurrency(stats.pendingAmount)} chờ xử lý`}
        actions={
          <Button variant="outline" onClick={fetchRefunds}>
            <RefreshCw size={16} /> Làm mới
          </Button>
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Tổng yêu cầu"
          value={stats.total}
          icon={<FileText className="text-[#0A68FF]" />}
        />
        <StatCard
          label="Chờ xử lý"
          value={stats.pending}
          icon={<Clock className="text-orange-500" />}
          accent={stats.pending > 0 ? 'orange' : 'default'}
        />
        <StatCard
          label="Tổng tiền hoàn"
          value={formatCurrency(stats.totalAmount)}
          icon={<DollarSign className="text-green-500" />}
          small
        />
        <StatCard
          label="Hoàn tất"
          value={stats.completed}
          icon={<CheckCircle2 className="text-green-500" />}
        />
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl p-2 shadow-sm flex gap-1 overflow-x-auto">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 ${
              statusTab === tab.key
                ? 'bg-[#0A68FF] text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
            <span className={`px-2 py-0.5 rounded-full text-xs ${
              statusTab === tab.key ? 'bg-white/20' : 'bg-gray-200 text-gray-600'
            }`}>
              {counts[tab.key] || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Tìm theo mã đơn, tên khách, dịch vụ..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          />
        </div>
      </div>

      {/* Refunds list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A68FF]" />
        </div>
      ) : refunds.length === 0 ? (
        <EmptyState
          icon={<DollarSign className="w-12 h-12" />}
          title="Không có yêu cầu hoàn tiền"
          description="Thử thay đổi bộ lọc hoặc tìm kiếm khác"
        />
      ) : (
        <div className="space-y-3">
          {refunds.map((r) => (
            <RefundRow
              key={r.id}
              refund={r}
              onView={() => setViewing(r)}
              onUpdateStatus={(status) => {
                // Nút nhanh ở danh sách phải mở đúng modal xác nhận (approve/reject/complete),
                // nếu chỉ set type 'update' thì không modal nào hiện ra.
                setNoteText(status === 'completed' ? 'Đã hoàn tiền qua cổng thanh toán' : '');
                setConfirm({
                  type:
                    status === 'approved' ? 'approve' : status === 'rejected' ? 'reject' : 'complete',
                  refund: r,
                });
              }}
            />
          ))}
        </div>
      )}

      {/* Modal xem chi tiết + xử lý */}
      <Modal
        isOpen={!!viewing}
        onClose={() => setViewing(null)}
        title="Chi tiết yêu cầu hoàn tiền"
        size="lg"
      >
        {viewing && (
          <div className="space-y-4">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-100">
              <div>
                <p className="text-xs text-gray-500">Mã đơn hàng</p>
                <p className="font-mono text-lg font-semibold text-[#0A68FF]">
                  {viewing.orderCode}
                </p>
              </div>
              <StatusBadge status={viewing.status} statusLabels={STATUS_LABELS} />
            </div>

            {/* Customer + Service */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 mb-1">Khách hàng</p>
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 bg-blue-50 rounded-full flex items-center justify-center">
                    <User size={16} className="text-[#0A68FF]" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{viewing.userName}</p>
                    <p className="text-xs text-gray-500">{viewing.userEmail}</p>
                  </div>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">Đối tác</p>
                <p className="font-medium text-gray-900 text-sm">{viewing.partnerName}</p>
              </div>
            </div>

            <div>
              <p className="text-xs text-gray-500 mb-1">Dịch vụ</p>
              <p className="font-medium text-gray-900">{viewing.serviceName}</p>
            </div>

            {/* Số tiền */}
            <div className="bg-gradient-to-r from-blue-50 to-orange-50 rounded-xl p-4 grid grid-cols-3 gap-3">
              <div>
                <p className="text-xs text-gray-500">Tổng đơn</p>
                <p className="text-lg font-bold text-gray-900">
                  {formatCurrency(viewing.originalAmount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Yêu cầu hoàn</p>
                <p className="text-lg font-bold text-[#0A68FF]">{formatCurrency(viewing.amount)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Tỷ lệ</p>
                <p className="text-lg font-bold text-orange-600">
                  {Math.round((viewing.amount / viewing.originalAmount) * 100)}%
                </p>
              </div>
            </div>

            {/* Lý do */}
            <div>
              <p className="text-xs text-gray-500 mb-1">Lý do hoàn tiền từ khách</p>
              <p className="text-gray-900 leading-relaxed bg-gray-50 rounded-xl p-3">
                {viewing.reason}
              </p>
            </div>

            {/* Timeline */}
            <div>
              <p className="text-xs text-gray-500 mb-2">Lịch sử</p>
              <div className="space-y-2">
                <TimelineRow
                  icon={<Clock size={14} />}
                  label="Yêu cầu được tạo"
                  time={viewing.requestedAt}
                />
                {viewing.processedAt && (
                  <TimelineRow
                    icon={<CheckCircle2 size={14} />}
                    label={
                      viewing.status === 'rejected'
                        ? 'Đã từ chối'
                        : viewing.status === 'completed'
                        ? 'Hoàn tất hoàn tiền'
                        : 'Đã xử lý'
                    }
                    time={viewing.processedAt}
                  />
                )}
              </div>
            </div>

            {viewing.adminNote && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Ghi chú admin</p>
                <p className="text-gray-900 bg-yellow-50 rounded-xl p-3 text-sm">
                  {viewing.adminNote}
                </p>
              </div>
            )}

            {/* Actions */}
            {viewing.status === 'pending' && (
              <div className="flex gap-2 pt-4 border-t border-gray-100">
                <Button
                  variant="outline"
                  className="flex-1 !text-red-600 !border-red-200 hover:!bg-red-50"
                  onClick={() => {
                    setNoteText('');
                    setConfirm({ type: 'reject', refund: viewing });
                    setViewing(null);
                  }}
                >
                  <X size={16} /> Từ chối
                </Button>
                <Button
                  className="flex-1 !bg-blue-600 hover:!bg-blue-700"
                  onClick={() => {
                    setNoteText('');
                    setConfirm({ type: 'approve', refund: viewing });
                    setViewing(null);
                  }}
                >
                  <CheckCircle2 size={16} /> Duyệt hoàn tiền
                </Button>
              </div>
            )}
            {viewing.status === 'approved' && (
              <div className="flex gap-2 pt-4 border-t border-gray-100">
                <Button
                  className="flex-1 !bg-green-600 hover:!bg-green-700"
                  onClick={() => handleComplete(viewing)}
                >
                  <CheckCircle2 size={16} /> Xác nhận đã hoàn tiền
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Modal nhập ghi chú */}
      <Modal
        isOpen={confirm?.type === 'approve' || confirm?.type === 'reject'}
        onClose={() => {
          setConfirm(null);
          setNoteText('');
        }}
        title={confirm?.type === 'approve' ? 'Duyệt hoàn tiền' : 'Từ chối hoàn tiền'}
        size="md"
      >
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-xs text-gray-500">Mã đơn</p>
            <p className="font-mono font-semibold text-[#0A68FF]">{confirm?.refund?.orderCode}</p>
            <p className="text-xs text-gray-500 mt-2">Số tiền</p>
            <p className="font-bold text-lg">{formatCurrency(confirm?.refund?.amount)}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ghi chú {confirm?.type === 'reject' ? '(lý do từ chối)' : '(tuỳ chọn)'}
            </label>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder={
                confirm?.type === 'reject'
                  ? 'Nhập lý do từ chối...'
                  : 'Ghi chú nội bộ cho đơn hoàn tiền...'
              }
              rows={4}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20 resize-none"
            />
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setConfirm(null);
                setNoteText('');
              }}
            >
              Huỷ
            </Button>
            <Button
              variant={confirm?.type === 'reject' ? 'outline' : 'primary'}
              className={
                confirm?.type === 'reject'
                  ? '!bg-red-600 !text-white hover:!bg-red-700 !border-red-600'
                  : ''
              }
              onClick={() => {
                const status = confirm?.type === 'approve' ? 'approved' : 'rejected';
                handleUpdateStatus(confirm.refund, status, noteText);
              }}
            >
              {confirm?.type === 'approve' ? 'Duyệt' : 'Từ chối'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal hoàn tất hoàn tiền */}
      <Modal
        isOpen={confirm?.type === 'complete'}
        onClose={() => {
          setConfirm(null);
          setNoteText('');
        }}
        title="Xác nhận hoàn tất hoàn tiền"
        size="md"
      >
        <div className="space-y-4">
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-xs text-gray-500">Mã đơn</p>
            <p className="font-mono font-semibold text-[#0A68FF]">{confirm?.refund?.orderCode}</p>
            <p className="text-xs text-gray-500 mt-2">Số tiền</p>
            <p className="font-bold text-lg text-green-600">{formatCurrency(confirm?.refund?.amount)}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mã giao dịch hoàn tiền
            </label>
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="VD: TXN-20260830-001"
              className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
            />
            <p className="text-xs text-gray-500 mt-1">
              Mã giao dịch từ cổng thanh toán (VNPay, MoMo, hoặc ngân hàng).
            </p>
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setConfirm(null);
                setNoteText('');
              }}
            >
              Huỷ
            </Button>
            <Button
              className="!bg-green-600 hover:!bg-green-700"
              onClick={() => handleUpdateStatus(confirm.refund, 'completed', noteText)}
            >
              <CheckCircle2 size={16} /> Xác nhận hoàn tất
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
function RefundRow({ refund, onView, onUpdateStatus }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-start gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-mono font-semibold text-[#0A68FF]">{refund.orderCode}</span>
            <StatusBadge status={refund.status} statusLabels={STATUS_LABELS} />
          </div>
          <p className="font-medium text-gray-900 text-sm">{refund.serviceName}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {refund.userName} · {refund.partnerName}
          </p>
          <p className="text-xs text-gray-400 mt-1 line-clamp-1">{refund.reason}</p>
        </div>

        <div className="text-right shrink-0">
          <p className="text-lg font-bold text-gray-900">{formatCurrency(refund.amount)}</p>
          <p className="text-xs text-gray-500">
            / {formatCurrency(refund.originalAmount)} (
            {Math.round((refund.amount / refund.originalAmount) * 100)}%)
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {new Date(refund.requestedAt).toLocaleDateString('vi-VN')}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-gray-100">
        <button
          onClick={onView}
          className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg inline-flex items-center gap-1"
        >
          <Eye size={14} /> Xem chi tiết
        </button>
        {refund.status === 'pending' && (
          <>
            <button
              onClick={() => onUpdateStatus('rejected')}
              className="px-3 py-1.5 text-xs bg-red-50 text-red-700 hover:bg-red-100 rounded-lg inline-flex items-center gap-1"
            >
              <X size={14} /> Từ chối
            </button>
            <button
              onClick={() => onUpdateStatus('approved')}
              className="px-3 py-1.5 text-xs bg-blue-600 text-white hover:bg-blue-700 rounded-lg inline-flex items-center gap-1"
            >
              <CheckCircle2 size={14} /> Duyệt
            </button>
          </>
        )}
        {refund.status === 'approved' && (
          <button
            onClick={() => onUpdateStatus('completed')}
            className="px-3 py-1.5 text-xs bg-green-600 text-white hover:bg-green-700 rounded-lg inline-flex items-center gap-1"
          >
            <CheckCircle2 size={14} /> Hoàn tất
          </button>
        )}
      </div>
    </motion.div>
  );
}

function TimelineRow({ icon, label, time }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <span className="text-[#0A68FF] mt-0.5">{icon}</span>
      <div className="flex-1">
        <p className="text-gray-900">{label}</p>
        <p className="text-xs text-gray-500">{new Date(time).toLocaleString('vi-VN')}</p>
      </div>
    </div>
  );
}
