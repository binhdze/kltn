import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search, RefreshCw, Plus, DollarSign, Clock, CheckCircle2,
  XCircle, Wallet, TrendingUp, AlertCircle, Eye, Loader2,
} from 'lucide-react';
import {
  PageHeader, Button, Modal, StatCard, StatusBadge, EmptyState,
  ConfirmDialog, ErrorState,
} from '../../components/common';
import { partnerService } from '../../services/partnerService';
import { walletService } from '../../services/walletService';
import { bankService } from '../../services/bankService';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';
import { useAsyncAction } from '../../hooks/useAsyncAction';

const STATUS_META = {
  pending: { label: 'Chờ duyệt', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  approved: { label: 'Đã duyệt', color: 'bg-blue-100 text-blue-700', icon: CheckCircle2 },
  processing: { label: 'Đang xử lý', color: 'bg-purple-100 text-purple-700', icon: TrendingUp },
  completed: { label: 'Hoàn tất', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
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
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value || 0);

// Fallback tại client — dùng khi BE/VietQR không khả dụng để dropdown
// không bao giờ rỗng. Danh sách 16 ngân hàng lớn nhất VN (chỉ những NH
// có thể dùng cho rút tiền — đã loại bỏ các ví điện tử/fintech).
const CLIENT_FALLBACK_BANKS = [
  { bin: '970436', code: 'VCB', name: 'Vietcombank', shortName: 'Vietcombank' },
  { bin: '970407', code: 'TCB', name: 'Techcombank', shortName: 'Techcombank' },
  { bin: '970422', code: 'MB', name: 'MBBank', shortName: 'MBBank' },
  { bin: '970415', code: 'ICB', name: 'VietinBank', shortName: 'VietinBank' },
  { bin: '970416', code: 'ACB', name: 'ACB', shortName: 'ACB' },
  { bin: '970418', code: 'BIDV', name: 'BIDV', shortName: 'BIDV' },
  { bin: '970423', code: 'TPB', name: 'TPBank', shortName: 'TPBank' },
  { bin: '970432', code: 'VPB', name: 'VPBank', shortName: 'VPBank' },
  { bin: '970403', code: 'STB', name: 'Sacombank', shortName: 'Sacombank' },
  { bin: '970437', code: 'HDB', name: 'HDBank', shortName: 'HDBank' },
  { bin: '970443', code: 'SHB', name: 'SHB', shortName: 'SHB' },
  { bin: '970441', code: 'VIB', name: 'VIB', shortName: 'VIB' },
  { bin: '970448', code: 'OCB', name: 'OCB', shortName: 'OCB' },
  { bin: '970426', code: 'MSB', name: 'MSB', shortName: 'MSB' },
  { bin: '970449', code: 'LPB', name: 'LPBank', shortName: 'LPBank' },
  { bin: '970454', code: 'VCCB', name: 'VietCapitalBank', shortName: 'VietCapitalBank' },
];

export default function PartnerPayouts() {
  const dispatch = useDispatch();
  const { execute } = useAsyncAction();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [requests, setRequests] = useState([]);
  const [balance, setBalance] = useState({ availableBalance: 0, totalWithdrawn: 0, pendingAmount: 0 });
  const [statusTab, setStatusTab] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [viewing, setViewing] = useState(null);
  const [confirmCreate, setConfirmCreate] = useState(false);
  const [bankName, setBankName] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [bankBin, setBankBin] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [banks, setBanks] = useState([]);
  const [verifyingAccount, setVerifyingAccount] = useState(false);
  const [accountVerified, setAccountVerified] = useState(false);
  const [accountHolderSuggested, setAccountHolderSuggested] = useState('');
  const [ledger, setLedger] = useState([]);
  const [showLedger, setShowLedger] = useState(false);

  const normalizePayout = (p) => ({
    id: p.publicId || p.public_id || p.id,
    amount: p.amount || 0,
    method: p.method || 'bank_transfer',
    bankName: p.bankName || p.bank_name,
    accountNumber: p.accountNumber || p.account_number,
    accountHolder: p.accountHolder || p.account_holder,
    note: p.note || p.description || '',
    status: p.status || 'pending',
    createdAt: p.createdAt || p.created_at,
    processedAt: p.processedAt || p.processed_at,
    adminNote: p.adminNote || p.admin_note,
    transactionId: p.transactionId || p.transaction_id,
  });

  const fetchData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [list, bal, ledgerRes] = await Promise.all([
        partnerService.getPayouts().catch(() => []),
        partnerService.getPayoutBalance().catch(() => ({})),
        walletService.transactions().catch(() => []),
      ]);
      const normalized = (Array.isArray(list) ? list : []).map(normalizePayout)
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setRequests(normalized);
      setBalance({
        availableBalance: bal.availableBalance || bal.available_balance || 0,
        totalWithdrawn: bal.totalWithdrawn || bal.total_withdrawn || 0,
        pendingAmount: bal.pendingAmount || bal.pending_amount || 0,
      });
      setLedger(Array.isArray(ledgerRes) ? ledgerRes : []);
    } catch (err) {
      setLoadError(err.message || 'Không tải được danh sách');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Auto-refresh + refetch khi user quay lại tab để thấy status thay đổi từ admin
  // (admin duyệt/từ chối/chuyển trạng thái).
  useEffect(() => {
    const interval = setInterval(() => {
      fetchData();
    }, 20000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchData();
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
  }, []);

  // Load danh sách ngân hàng khi mở modal tạo yêu cầu
  useEffect(() => {
    if (!showCreate || banks.length > 0) return;
    bankService.supported()
      .then((list) => {
        // bankService đã unwrap body.data → list là array các ngân hàng
        if (Array.isArray(list) && list.length > 0) {
          setBanks(list);
        } else {
          // Fallback tại FE nếu BE không trả gì — luôn có list để dropdown không rỗng
          setBanks(CLIENT_FALLBACK_BANKS);
        }
      })
      .catch(() => {
        // Lỗi mạng — dùng fallback tại client
        setBanks(CLIENT_FALLBACK_BANKS);
      });
  }, [showCreate, banks.length]);

  const handleVerifyAccount = async () => {
    if (!bankBin || !accountNumber.trim()) return;
    setVerifyingAccount(true);
    setAccountVerified(false);
    setAccountHolderSuggested('');
    try {
      const res = await bankService.verify(bankBin, accountNumber.trim());
      const data = res?.data ?? res;
      if (data?.valid === false) {
        dispatch(showToast({ type: 'error', message: data.message || 'Số tài khoản không hợp lệ' }));
        setAccountVerified(false);
        return;
      }
      if (data?.accountHolder) {
        setAccountHolderSuggested(data.accountHolder);
        setAccountHolder(data.accountHolder);
        setAccountVerified(true);
        dispatch(showToast({ type: 'success', message: `Đã xác minh: ${data.accountHolder}` }));
      } else {
        // VietQR fail → fallback cho phép submit, admin verify thủ công
        setAccountVerified(true);
        dispatch(showToast({
          type: 'warning',
          message: data?.message || 'Không thể xác minh tự động — admin sẽ kiểm tra thủ công',
        }));
      }
    } catch (err) {
      dispatch(showToast({ type: 'error', message: 'Lỗi xác minh tài khoản' }));
    } finally {
      setVerifyingAccount(false);
    }
  };

  const filtered = useMemo(() => {
    if (statusTab === 'all') return requests;
    return requests.filter((r) => r.status === statusTab);
  }, [requests, statusTab]);

  const handleCreateRequest = async () => {
    const val = Number(amount);
    if (!val || val <= 0) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng nhập số tiền hợp lệ' }));
      return;
    }
    if (val > balance.availableBalance) {
      dispatch(showToast({ type: 'warning', message: `Số dư khả dụng chỉ ${formatCurrency(balance.availableBalance)}` }));
      return;
    }
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      dispatch(showToast({ type: 'warning', message: 'Vui lòng nhập đầy đủ thông tin ngân hàng' }));
      return;
    }
    await execute({
      action: () => partnerService.createPayout({
        amount: val,
        // BE là Java/Spring Jackson SNAKE_CASE — gửi snake_case để BE nhận được giá trị
        bank_name: bankName.trim(),
        bank_code: bankCode || null,
        bank_bin: bankBin || null,
        account_number: accountNumber.trim(),
        account_holder: accountHolder.trim(),
        note: note.trim(),
        method: 'bank_transfer',
      }),
      successMessage: 'Đã gửi yêu cầu rút tiền',
      errorMessage: 'Gửi yêu cầu thất bại',
      onSuccess: () => {
        setShowCreate(false);
        setAmount('');
        setNote('');
        setBankName('');
        setBankCode('');
        setBankBin('');
        setAccountNumber('');
        setAccountHolder('');
        setAccountHolderSuggested('');
        setAccountVerified(false);
        fetchData();
      },
    });
    setConfirmCreate(false);
  };

  const counts = {
    all: requests.length,
    pending: requests.filter((r) => r.status === 'pending').length,
    approved: requests.filter((r) => r.status === 'approved').length,
    processing: requests.filter((r) => r.status === 'processing').length,
    completed: requests.filter((r) => r.status === 'completed').length,
    rejected: requests.filter((r) => r.status === 'rejected').length,
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Yêu cầu rút tiền"
        subtitle={`Số dư khả dụng: ${formatCurrency(balance.availableBalance)}`}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowLedger(true)}>
              <Wallet size={16} /> Lịch sử ví
            </Button>
            <Button variant="outline" onClick={fetchData} disabled={isLoading}>
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} /> Làm mới
            </Button>
            <Button className="!bg-[#FF6436] hover:!bg-[#E85A2A]" onClick={() => setShowCreate(true)}>
              <Plus size={16} /> Yêu cầu rút tiền
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-[#FF6436] to-[#E85A2A] text-white rounded-2xl p-5">
          <div className="flex items-center gap-2 text-white/80 mb-2">
            <Wallet size={18} />
            <span className="text-sm">Số dư khả dụng</span>
          </div>
          <p className="text-2xl font-bold">{formatCurrency(balance.availableBalance)}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 text-green-600 mb-2">
            <CheckCircle2 size={18} />
            <span className="text-sm">Đã rút (tổng)</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{formatCurrency(balance.totalWithdrawn)}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 text-yellow-600 mb-2">
            <Clock size={18} />
            <span className="text-sm">Đang chờ duyệt</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{formatCurrency(balance.pendingAmount)}</p>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 text-blue-600 mb-2">
            <AlertCircle size={18} />
            <span className="text-sm">Số yêu cầu</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{requests.length}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl p-2 shadow-sm flex gap-1 overflow-x-auto">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 ${
              statusTab === tab.key ? 'bg-[#FF6436] text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
            <span className={`px-2 py-0.5 rounded-full text-xs ${statusTab === tab.key ? 'bg-white/20' : 'bg-gray-200 text-gray-600'}`}>
              {counts[tab.key] || 0}
            </span>
          </button>
        ))}
      </div>

      {loadError ? (
        <ErrorState title="Không tải được danh sách" message={loadError} onRetry={fetchData} />
      ) : isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-12 h-12 animate-spin text-[#FF6436]" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<DollarSign className="w-12 h-12" />}
          title="Chưa có yêu cầu nào"
          description="Nhấn 'Yêu cầu rút tiền' để tạo yêu cầu mới"
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => (
            <PayoutRow key={req.id} req={req} onView={() => setViewing(req)} />
          ))}
        </div>
      )}

      <Modal
        isOpen={showCreate}
        onClose={() => { setShowCreate(false); setAmount(''); setNote(''); }}
        title="Yêu cầu rút tiền"
        size="md"
      >
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-[#FFF0EB] to-[#FFE4D9] rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">Số dư khả dụng</p>
                <p className="text-2xl font-bold text-[#FF6436]">{formatCurrency(balance.availableBalance)}</p>
              </div>
              <Wallet size={32} className="text-[#FF6436] opacity-50" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Số tiền rút <span className="text-red-500">*</span></label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="VD: 5000000"
              min={10000}
              max={balance.availableBalance}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20"
            />
            <p className="text-xs text-gray-500 mt-1">
              Tối đa: {formatCurrency(balance.availableBalance)}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ngân hàng <span className="text-red-500">*</span></label>
              <select
                value={bankBin}
                onChange={(e) => {
                  const bin = e.target.value;
                  const found = banks.find((b) => b.bin === bin);
                  setBankBin(bin);
                  setBankName(found?.name || '');
                  setBankCode(found?.code || '');
                  setAccountVerified(false);
                  setAccountHolderSuggested('');
                }}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 bg-white"
              >
                <option value="">-- Chọn ngân hàng --</option>
                {banks.map((b) => (
                  <option key={b.bin} value={b.bin}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
              {banks.length === 0 && (
                <p className="text-xs text-gray-400 mt-1">Đang tải danh sách...</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Số tài khoản <span className="text-red-500">*</span></label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => {
                    setAccountNumber(e.target.value.replace(/\D/g, ''));
                    setAccountVerified(false);
                    setAccountHolderSuggested('');
                  }}
                  onBlur={() => {
                    if (bankBin && accountNumber.trim().length >= 6) {
                      handleVerifyAccount();
                    }
                  }}
                  placeholder="VD: 0123456789"
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 font-mono"
                />
                <button
                  type="button"
                  onClick={handleVerifyAccount}
                  disabled={!bankBin || !accountNumber.trim() || verifyingAccount}
                  className="px-3 py-2 bg-blue-50 text-blue-700 rounded-xl hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium inline-flex items-center gap-1"
                >
                  {verifyingAccount ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={12} />
                  )}
                  Xác minh
                </button>
              </div>
              {accountVerified && accountHolderSuggested && (
                <p className="text-xs text-green-600 mt-1">
                  ✓ Đã xác minh: <strong>{accountHolderSuggested}</strong>
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Chủ tài khoản <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value.toUpperCase())}
                placeholder={accountHolderSuggested || 'VD: NGUYEN VAN A'}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 uppercase"
              />
              <p className="text-xs text-gray-500 mt-1">
                {accountHolderSuggested
                  ? 'Đã tự động điền từ xác minh — có thể chỉnh sửa nếu cần'
                  : 'Nhập tên chủ tài khoản (đúng như trên thẻ/sổ)'}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú (tuỳ chọn)</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Rút doanh thu tuần này"
              rows={2}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6436]/20 resize-none"
            />
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-xs text-yellow-700">
            ⚠️ Yêu cầu sẽ được admin xử lý trong 1-3 ngày làm việc. Phí chuyển khoản: 0đ
          </div>

          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" onClick={() => { setShowCreate(false); setAmount(''); setNote(''); setBankName(''); setAccountNumber(''); setAccountHolder(''); }}>
              Hủy
            </Button>
            <Button
              className="!bg-[#FF6436] hover:!bg-[#E85A2A]"
              disabled={!amount || !bankName.trim() || !accountNumber.trim() || !accountHolder.trim()}
              onClick={() => setConfirmCreate(true)}
            >
              Gửi yêu cầu
            </Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!viewing} onClose={() => setViewing(null)} title="Chi tiết yêu cầu rút tiền" size="md">
        {viewing && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 pb-4 border-b border-gray-100">
              <div className="flex-1">
                <p className="text-xs text-gray-500">Mã yêu cầu</p>
                <p className="font-mono font-bold text-[#FF6436]">#{viewing.id}</p>
              </div>
              <StatusBadge
                status={viewing.status}
                statusLabels={Object.fromEntries(Object.entries(STATUS_META).map(([k, v]) => [k, v.label]))}
              />
            </div>

            <div className="bg-gradient-to-r from-[#FFF0EB] to-[#FFE4D9] rounded-xl p-4">
              <p className="text-xs text-gray-500 mb-1">Số tiền</p>
              <p className="text-3xl font-bold text-[#FF6436]">{formatCurrency(viewing.amount)}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {viewing.bankName && (
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Ngân hàng</p>
                  <p className="font-medium text-sm">{viewing.bankName}</p>
                </div>
              )}
              {viewing.accountNumber && (
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Số TK</p>
                  <p className="font-medium text-sm font-mono">{viewing.accountNumber}</p>
                </div>
              )}
              <div className="bg-gray-50 rounded-xl p-3 col-span-2">
                <p className="text-xs text-gray-500">Ngày tạo</p>
                <p className="font-medium text-sm">
                  {viewing.createdAt ? new Date(viewing.createdAt).toLocaleString('vi-VN') : '—'}
                </p>
              </div>
            </div>

            {viewing.transactionId && (
              <div className="bg-blue-50 rounded-xl p-3">
                <p className="text-xs text-gray-500">Mã giao dịch</p>
                <p className="font-mono font-medium text-blue-700">{viewing.transactionId}</p>
              </div>
            )}

            {viewing.adminNote && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Ghi chú từ admin</p>
                <p className="text-gray-900 bg-yellow-50 rounded-xl p-3 text-sm">{viewing.adminNote}</p>
              </div>
            )}

            {viewing.note && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Ghi chú của bạn</p>
                <p className="text-gray-900 bg-gray-50 rounded-xl p-3 text-sm">{viewing.note}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={confirmCreate}
        onClose={() => setConfirmCreate(false)}
        onConfirm={handleCreateRequest}
        title="Xác nhận yêu cầu rút tiền"
        message={`Bạn có chắc muốn rút ${formatCurrency(Number(amount))}? Yêu cầu sẽ được gửi đến admin để duyệt.`}
        confirmText="Xác nhận"
        variant="info"
      />

      <Modal isOpen={showLedger} onClose={() => setShowLedger(false)} title="Lịch sử giao dịch ví" size="lg">
        {ledger.length === 0 ? (
          <EmptyState
            icon={<Wallet className="w-12 h-12" />}
            title="Chưa có giao dịch"
            description="Các giao dịch doanh thu và rút tiền sẽ hiển thị tại đây."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2 pr-2">Thời gian</th>
                  <th className="py-2 pr-2">Loại</th>
                  <th className="py-2 pr-2">Mã đơn</th>
                  <th className="py-2 pr-2 text-right">Số tiền</th>
                  <th className="py-2 pr-2 text-right">Số dư</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((tx) => {
                  const isCredit = ['ORDER_SETTLEMENT', 'ADJUSTMENT', 'REFUND'].includes(tx.type);
                  const labelMap = {
                    ORDER_SETTLEMENT: 'Doanh thu đơn hàng',
                    WITHDRAWAL: 'Rút tiền',
                    REFUND: 'Hoàn tiền',
                    ADJUSTMENT: 'Điều chỉnh',
                  };
                  const hasBreakdown = tx.type === 'ORDER_SETTLEMENT'
                    && tx.grossAmount != null && tx.platformFee != null;
                  return (
                    <tr key={tx.id || tx.publicId} className="border-b last:border-0 align-top">
                      <td className="py-2 pr-2 text-gray-700">
                        {tx.createdAt ? new Date(tx.createdAt).toLocaleString('vi-VN') : '—'}
                      </td>
                      <td className="py-2 pr-2">
                        <span className={`px-2 py-0.5 rounded text-xs ${isCredit ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                          {labelMap[tx.type] || tx.type}
                        </span>
                        {hasBreakdown && (
                          <details className="mt-1">
                            <summary className="text-[11px] text-gray-500 cursor-pointer hover:text-gray-700 list-none">
                              Chi tiết phí
                            </summary>
                            <div className="mt-1 pl-2 border-l-2 border-orange-200 text-[11px] space-y-0.5 text-gray-600">
                              <div className="flex justify-between gap-2">
                                <span>Tổng đơn:</span>
                                <span className="font-medium">{formatCurrency(tx.grossAmount)}</span>
                              </div>
                              <div className="flex justify-between gap-2">
                                <span>Phí sàn ({tx.grossAmount
                                  ? Math.round(tx.platformFee * 1000 / tx.grossAmount) / 10
                                  : 0}%):</span>
                                <span className="font-medium text-red-600">−{formatCurrency(tx.platformFee)}</span>
                              </div>
                              <div className="flex justify-between gap-2 border-t border-gray-200 pt-0.5">
                                <span className="font-medium">Thực nhận:</span>
                                <span className="font-bold text-green-700">{formatCurrency(tx.amount)}</span>
                              </div>
                            </div>
                          </details>
                        )}
                      </td>
                      <td className="py-2 pr-2 font-mono text-gray-600">
                        {tx.orderPublicId || tx.orderId || tx.payoutPublicId || tx.payoutId || '—'}
                      </td>
                      <td className={`py-2 pr-2 text-right font-medium ${isCredit ? 'text-green-600' : 'text-red-600'}`}>
                        {isCredit ? '+' : '−'}{formatCurrency(tx.amount)}
                      </td>
                      <td className="py-2 pr-2 text-right text-gray-700">{formatCurrency(tx.balanceAfter)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </motion.div>
  );
}

function PayoutRow({ req, onView }) {
  const sm = STATUS_META[req.status] || STATUS_META.pending;
  const Icon = sm.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="flex items-center gap-3 flex-wrap">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-gray-100">
          <DollarSign size={20} className="text-[#FF6436]" />
        </div>
        <div className="flex-1 min-w-[180px]">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="font-mono text-xs text-gray-400">#{req.id}</span>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${sm.color}`}>
              <Icon size={10} className="inline mr-1" />{sm.label}
            </span>
          </div>
          <p className="text-xl font-bold text-[#FF6436]">{formatCurrency(req.amount)}</p>
          {req.note && <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{req.note}</p>}
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs text-gray-500">
            {req.createdAt ? new Date(req.createdAt).toLocaleDateString('vi-VN') : '—'}
          </p>
          {req.transactionId && (
            <p className="text-xs text-blue-600 mt-1 font-mono">
              TXN: {req.transactionId.slice(-12)}
            </p>
          )}
          <button
            onClick={onView}
            className="mt-2 px-3 py-1.5 text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg inline-flex items-center gap-1"
          >
            <Eye size={12} /> Chi tiết
          </button>
        </div>
      </div>
    </motion.div>
  );
}
