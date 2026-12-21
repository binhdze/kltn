import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search, RefreshCw, Clock, CheckCircle2, X, DollarSign,
  Wallet, AlertCircle, Eye, Building2, User, FileText,
  CheckCircle, XCircle, Hash, Calendar,
} from 'lucide-react';
import {
  PageHeader, Button, Modal, EmptyState, StatCard, StatusBadge,
} from '../../components/common';
import { adminService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const STATUS_META = {
  pending: { label: 'Chờ duyệt', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  approved: { label: 'Đã duyệt', color: 'bg-blue-100 text-blue-700', icon: CheckCircle2 },
  processing: { label: 'Đang xử lý', color: 'bg-purple-100 text-purple-700', icon: RefreshCw },
  completed: { label: 'Hoàn tất', color: 'bg-green-100 text-green-700', icon: CheckCircle },
  rejected: { label: 'Từ chối', color: 'bg-red-100 text-red-700', icon: XCircle },
};

const STATUS_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'processing', label: 'Đang xử lý' },
  { key: 'completed', label: 'Hoàn tất' },
  { key: 'rejected', label: 'Từ chối' },
];

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value || 0);

export default function AdminWithdrawals() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [withdrawals, setWithdrawals] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    processing: 0,
    completed: 0,
    rejected: 0,
    pendingAmount: 0,
    totalAmount: 0,
  });
  const [statusTab, setStatusTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewing, setViewing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [transactionId, setTransactionId] = useState('');

  const fetchWithdrawals = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getWithdrawals({
        status: statusTab,
        search: searchTerm,
      });
      if (res.success) {
        setWithdrawals(res.data.withdrawals || []);
        setStats(res.data.stats || stats);
      }
    } catch {
      dispatch(showToast({ type: 'error', message: 'Không tải được danh sách yêu cầu' }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchWithdrawals, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusTab]);

  useEffect(() => {
    const t = setTimeout(fetchWithdrawals, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  // Auto-refresh để đồng bộ yêu cầu rút tiền mới từ partner (mỗi 15s).
  // Dùng visibilitychange để refetch ngay khi user quay lại tab admin.
  useEffect(() => {
    const interval = setInterval(() => {
      fetchWithdrawals();
    }, 15000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchWithdrawals();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onVisibilityChange);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onVisibilityChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusTab, searchTerm]);

  const handleUpdateStatus = async (item, status, note = '', txn = '') => {
    // Backend PUT /admin/withdrawals/{publicId}/status dùng publicId (UUID),
    // KHÔNG phải id (Long). Gửi nhầm id → 404 PAYOUT_NOT_FOUND.
    const idForApi = item.publicId || item.public_id || item.id;
    const res = await adminService.updateWithdrawalStatus(idForApi, status, note, txn);
    if (res.success) {
      dispatch(
        showToast({
          type: 'success',
          message:
            status === 'approved'
              ? 'Đã duyệt yêu cầu rút tiền'
              : status === 'rejected'
              ? 'Đã từ chối yêu cầu'
              : status === 'processing'
              ? 'Đã chuyển sang đang xử lý'
              : status === 'completed'
              ? 'Đã hoàn tất chuyển khoản'
              : 'Cập nhật thành công',
        })
      );
      fetchWithdrawals();
      setViewing(null);
    } else {
      dispatch(showToast({ type: 'error', message: 'Cập nhật thất bại' }));
    }
    setConfirm(null);
    setNoteText('');
    setTransactionId('');
  };

  const counts = {
    all: stats.total,
    pending: stats.pending,
    approved: stats.approved,
    processing: stats.processing,
    completed: stats.completed,
    rejected: stats.rejected,
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Duyệt rút tiền"
        subtitle={`${stats.pending} yêu cầu chờ duyệt · ${formatCurrency(stats.pendingAmount)}`}
        actions={
          <div className="flex items-center gap-2">
            {isLoading && (
              <span className="text-xs text-gray-400 inline-flex items-center gap-1">
                <RefreshCw size={12} className="animate-spin" /> Đang đồng bộ...
              </span>
            )}
            <Button variant="outline" onClick={fetchWithdrawals}>
              <RefreshCw size={16} /> Làm mới
            </Button>
          </div>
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
          label="Chờ duyệt"
          value={stats.pending}
          icon={<Clock className="text-orange-500" />}
        />
        <StatCard
          label="Tiền chờ duyệt"
          value={formatCurrency(stats.pendingAmount)}
          icon={<Wallet className="text-yellow-500" />}
          small
        />
        <StatCard
          label="Đã hoàn tất"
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
            <span
              className={`px-2 py-0.5 rounded-full text-xs ${
                statusTab === tab.key ? 'bg-white/20' : 'bg-gray-200 text-gray-600'
              }`}
            >
              {counts[tab.key] || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={20}
          />
          <input
            type="text"
            placeholder="Tìm theo tên đối tác, mã yêu cầu, ngân hàng..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          />
        </div>
      </div>

      {/* Withdrawals list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A68FF]" />
        </div>
      ) : withdrawals.length === 0 ? (
        <EmptyState
          icon={<DollarSign className="w-12 h-12" />}
          title="Không có yêu cầu rút tiền"
          description="Thử thay đổi bộ lọc hoặc tìm kiếm khác"
        />
      ) : (
        <div className="space-y-3">
          {withdrawals.map((w) => (
            <WithdrawalRow
              key={w.id}
              item={w}
              onView={() => setViewing(w)}
              onUpdateStatus={(status) => {
                setNoteText('');
                setTransactionId('');
                setConfirm({ type: status, item: w });
              }}
            />
          ))}
        </div>
      )}

      {/* Modal xem chi tiết */}
      <Modal
        isOpen={!!viewing}
        onClose={() => setViewing(null)}
        title="Chi tiết yêu cầu rút tiền"
        size="lg"
      >
        {viewing && (
          <div className="space-y-4">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-100">
              <div>
                <p className="text-xs text-gray-500">Mã yêu cầu</p>
                <p className="font-mono text-lg font-semibold text-[#0A68FF]">
                  #{viewing.id}
                </p>
              </div>
              <StatusBadge
                status={viewing.status}
                statusLabels={Object.fromEntries(
                  Object.entries(STATUS_META).map(([k, v]) => [k, v.label])
                )}
              />
            </div>

            {/* Partner info */}
            <div className="bg-blue-50 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shrink-0">
                  <Building2 size={20} className="text-[#0A68FF]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">{viewing.partnerName}</p>
                  <p className="text-xs text-gray-500">{viewing.partnerEmail}</p>
                  <p className="text-xs text-gray-400 mt-0.5">ID: {viewing.partnerId}</p>
                </div>
              </div>
            </div>

            {/* Số tiền */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4">
              <p className="text-xs text-gray-500">Số tiền yêu cầu rút</p>
              <p className="text-3xl font-bold text-[#0A68FF] mt-1">
                {formatCurrency(viewing.amount)}
              </p>
            </div>

            {/* Thông tin ngân hàng */}
            <div>
              <p className="text-xs text-gray-500 mb-2">Thông tin nhận tiền</p>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Ngân hàng</p>
                  <p className="font-medium text-sm mt-1">{viewing.bankName}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Số tài khoản</p>
                  <p className="font-medium text-sm mt-1 font-mono">
                    {viewing.accountNumber}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Chủ tài khoản</p>
                  <p className="font-medium text-sm mt-1">{viewing.accountHolder}</p>
                </div>
              </div>
            </div>

            {/* Ghi chú từ partner */}
            {viewing.note && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Ghi chú từ đối tác</p>
                <p className="text-gray-900 bg-gray-50 rounded-xl p-3 text-sm">
                  {viewing.note}
                </p>
              </div>
            )}

            {/* Transaction ID */}
            {viewing.transactionId && (
              <div className="bg-blue-50 rounded-xl p-3">
                <p className="text-xs text-gray-500">Mã giao dịch</p>
                <p className="font-mono font-medium text-blue-700 text-sm">
                  {viewing.transactionId}
                </p>
              </div>
            )}

            {/* Timeline */}
            <div>
              <p className="text-xs text-gray-500 mb-2">Lịch sử</p>
              <div className="space-y-2">
                <TimelineRow
                  icon={<Calendar size={14} />}
                  label="Yêu cầu được tạo"
                  time={viewing.createdAt}
                />
                {viewing.processedAt && (
                  <TimelineRow
                    icon={<CheckCircle2 size={14} />}
                    label={
                      viewing.status === 'completed'
                        ? 'Đã hoàn tất'
                        : viewing.status === 'rejected'
                        ? 'Đã từ chối'
                        : 'Đã xử lý'
                    }
                    time={viewing.processedAt}
                  />
                )}
              </div>
            </div>

            {/* Admin note */}
            {viewing.adminNote && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Ghi chú xử lý</p>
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
                    setTransactionId('');
                    setConfirm({ type: 'rejected', item: viewing });
                    setViewing(null);
                  }}
                >
                  <X size={16} /> Từ chối
                </Button>
                <Button
                  className="flex-1 !bg-blue-600 hover:!bg-blue-700"
                  onClick={() => {
                    setNoteText('');
                    setTransactionId('');
                    setConfirm({ type: 'approved', item: viewing });
                    setViewing(null);
                  }}
                >
                  <CheckCircle2 size={16} /> Duyệt yêu cầu
                </Button>
              </div>
            )}
            {viewing.status === 'approved' && (
              <div className="flex gap-2 pt-4 border-t border-gray-100">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setNoteText('');
                    setTransactionId('');
                    setConfirm({ type: 'processing', item: viewing });
                    setViewing(null);
                  }}
                >
                  <RefreshCw size={16} /> Chuyển đang xử lý
                </Button>
                <Button
                  className="flex-1 !bg-green-600 hover:!bg-green-700"
                  onClick={() => {
                    setNoteText('');
                    setTransactionId('');
                    setConfirm({ type: 'completed', item: viewing });
                    setViewing(null);
                  }}
                >
                  <CheckCircle2 size={16} /> Xác nhận đã chuyển tiền
                </Button>
              </div>
            )}
            {viewing.status === 'processing' && (
              <div className="flex gap-2 pt-4 border-t border-gray-100">
                <Button
                  className="flex-1 !bg-green-600 hover:!bg-green-700"
                  onClick={() => {
                    setNoteText('');
                    setTransactionId('');
                    setConfirm({ type: 'completed', item: viewing });
                    setViewing(null);
                  }}
                >
                  <CheckCircle2 size={16} /> Xác nhận đã chuyển tiền
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Modal nhập ghi chú + transaction id */}
      <Modal
        isOpen={
          confirm?.type === 'approved' ||
          confirm?.type === 'rejected' ||
          confirm?.type === 'processing' ||
          confirm?.type === 'completed'
        }
        onClose={() => {
          setConfirm(null);
          setNoteText('');
          setTransactionId('');
        }}
        title={
          confirm?.type === 'approved'
            ? 'Duyệt yêu cầu rút tiền'
            : confirm?.type === 'rejected'
            ? 'Từ chối yêu cầu'
            : confirm?.type === 'processing'
            ? 'Chuyển trạng thái xử lý'
            : 'Xác nhận hoàn tất'
        }
        size="md"
      >
        <div className="space-y-4">
          {/* Tóm tắt */}
          <div className="bg-gray-50 rounded-xl p-3 space-y-1">
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-500">Đối tác</p>
              <p className="font-medium text-sm">{confirm?.item?.partnerName}</p>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-500">Số tiền</p>
              <p className="font-bold text-lg text-[#0A68FF]">
                {formatCurrency(confirm?.item?.amount)}
              </p>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-500">Ngân hàng</p>
              <p className="text-sm">
                {confirm?.item?.bankName} - {confirm?.item?.accountNumber}
              </p>
            </div>
          </div>

          {/* Transaction ID (chỉ với completed) */}
          {confirm?.type === 'completed' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mã giao dịch (tuỳ chọn)
              </label>
              <input
                type="text"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="VD: TXN-2026-0830-001"
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20 font-mono text-sm"
              />
            </div>
          )}

          {/* Note */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ghi chú {confirm?.type === 'rejected' ? '(lý do từ chối)' : '(tuỳ chọn)'}
            </label>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder={
                confirm?.type === 'rejected'
                  ? 'Nhập lý do từ chối...'
                  : 'Ghi chú nội bộ...'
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
                setTransactionId('');
              }}
            >
              Huỷ
            </Button>
            <Button
              variant={confirm?.type === 'rejected' ? 'outline' : 'primary'}
              disabled={confirm?.type === 'rejected' && !noteText.trim()}
              className={
                confirm?.type === 'rejected'
                  ? '!bg-red-600 !text-white hover:!bg-red-700 !border-red-600 disabled:opacity-50 disabled:cursor-not-allowed'
                  : confirm?.type === 'completed'
                  ? '!bg-green-600 hover:!bg-green-700'
                  : ''
              }
              onClick={() => {
                handleUpdateStatus(confirm.item, confirm.type, noteText, transactionId);
              }}
            >
              {confirm?.type === 'approved' && 'Duyệt'}
              {confirm?.type === 'rejected' && 'Từ chối'}
              {confirm?.type === 'processing' && 'Chuyển xử lý'}
              {confirm?.type === 'completed' && 'Hoàn tất'}
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}

// ============ Sub components ============
function WithdrawalRow({ item, onView, onUpdateStatus }) {
  const sm = STATUS_META[item.status] || STATUS_META.pending;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-start gap-3 flex-wrap">
        <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center shrink-0">
          <Wallet size={22} className="text-orange-500" />
        </div>

        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-mono text-xs text-gray-500">#{item.id}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${sm.color}`}
            >
              {sm.label}
            </span>
          </div>
          <p className="font-semibold text-gray-900 text-sm">
            <Building2 size={12} className="inline mr-1 text-gray-400" />
            {item.partnerName}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            {item.bankName} · {item.accountNumber} · {item.accountHolder}
          </p>
          {item.note && (
            <p className="text-xs text-gray-400 mt-1 line-clamp-1 italic">
              "{item.note}"
            </p>
          )}
        </div>

        <div className="text-right shrink-0">
          <p className="text-xl font-bold text-[#0A68FF]">
            {formatCurrency(item.amount)}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {new Date(item.createdAt).toLocaleDateString('vi-VN')}
          </p>
          {item.transactionId && (
            <p className="text-xs text-blue-600 mt-1 font-mono">
              TXN: {item.transactionId.slice(-10)}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-gray-100">
        <button
          onClick={onView}
          className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg inline-flex items-center gap-1"
        >
          <Eye size={14} /> Xem chi tiết
        </button>
        {item.status === 'pending' && (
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
        {item.status === 'approved' && (
          <button
            onClick={() => onUpdateStatus('completed')}
            className="px-3 py-1.5 text-xs bg-green-600 text-white hover:bg-green-700 rounded-lg inline-flex items-center gap-1"
          >
            <CheckCircle2 size={14} /> Xác nhận đã chuyển
          </button>
        )}
        {item.status === 'processing' && (
          <button
            onClick={() => onUpdateStatus('completed')}
            className="px-3 py-1.5 text-xs bg-green-600 text-white hover:bg-green-700 rounded-lg inline-flex items-center gap-1"
          >
            <CheckCircle2 size={14} /> Xác nhận đã chuyển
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
