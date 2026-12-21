import { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Calendar, Download, TrendingUp, TrendingDown, Users, Wallet, ArrowUpRight, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { PageHeader, Button } from '../../components/common';
import { partnerService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';

const formatShortCurrency = (value) => {
  if (!value) return '0';
  if (value >= 1000000000) return `${(value / 1000000000).toFixed(1)}B`;
  if (value >= 1000000) return `${(value / 1000000).toFixed(0)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
  return value?.toString() || '0';
};

const formatCurrency = (value) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value || 0);
};

const formatDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

export default function PartnerRevenue() {
  const dispatch = useDispatch();
  const currentUser = useSelector((s) => s.auth.user);
  const [isLoading, setIsLoading] = useState(true);
  const [period, setPeriod] = useState('month');
  const [data, setData] = useState(null);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await partnerService.getDashboard({ period });
        if (res.success) setData(res.data);
      } catch {
        dispatch(showToast({ type: 'error', message: 'Lỗi tải dữ liệu' }));
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [period, dispatch]);

  const handleExport = () => {
    if (!data) return;
    const chartRows = (data.chartData || [])
      .map((c) => `${c.date},${c.value}`).join('\n');
    const csv = [
      ['Báo cáo doanh thu', `Kỳ: ${period}`, `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`],
      [],
      ['Tổng doanh thu', data.totalRevenue || 0],
      ['Đơn đã thanh toán', data.paidOrders || 0],
      ['Đơn chờ thanh toán', data.pendingOrders || 0],
      ['Giá trị TB/đơn', data.averageOrder || 0],
      [],
      ['Ngày', 'Doanh thu'],
      chartRows,
    ].map((row) => row.join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `revenue_${period}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    dispatch(showToast({ type: 'success', message: 'Đã xuất báo cáo' }));
  };

  const chartData = useMemo(() => {
    const items = data?.chartData || [];
    return items.map((d) => ({ date: d.date, value: Number(d.value) / 1000000 })); // triệu
  }, [data]);

  const maxVal = Math.max(...(chartData.map((c) => c.value).length ? chartData.map((c) => c.value) : [1]), 1);
  const periodLabel = period === 'week' ? 'tuần' : period === 'month' ? 'tháng' : period === 'quarter' ? 'quý' : 'năm';

  const payouts = data?.payouts || [];
  const totalPaid = (data?.payouts || [])
    .filter((p) => p.status === 'completed')
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const totalPendingPayout = (data?.payouts || [])
    .filter((p) => p.status === 'pending' || p.status === 'approved' || p.status === 'processing')
    .reduce((s, p) => s + (Number(p.amount) || 0), 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6436]" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Doanh thu"
        subtitle={`Theo dõi doanh thu · ${currentUser?.name || currentUser?.companyName || 'Đối tác'}`}
        actions={
          <Button onClick={handleExport} className="bg-[#FF6436] hover:bg-[#E85A2A]">
            <Download size={18} /> Xuất CSV
          </Button>
        }
      />

      {/* Period filter */}
      <div className="bg-white rounded-xl p-3 shadow-sm flex flex-wrap gap-2 items-center">
        <Calendar size={18} className="text-gray-500 ml-2" />
        {[
          { key: 'week', label: '7 ngày' },
          { key: 'month', label: '30 ngày' },
          { key: 'quarter', label: 'Quý' },
          { key: 'year', label: 'Năm' },
        ].map((p) => (
          <button
            key={p.key}
            onClick={() => setPeriod(p.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              period === p.key ? 'bg-[#FF6436] text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-[#FF6436] to-[#E85A2A] text-white rounded-2xl p-6 shadow-md shadow-orange-500/20">
          <div className="flex items-center gap-2 text-white/80 mb-2">
            <TrendingUp size={18} />
            <span className="text-sm">Doanh thu {periodLabel}</span>
          </div>
          <p className="text-3xl font-bold">{formatCurrency(data?.totalRevenue || 0)}</p>
          <p className="text-xs text-white/70 mt-1">Tổng tiền đã thanh toán</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <Users size={18} />
            <span className="text-sm">Đơn đã thanh toán</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{data?.paidOrders || 0}</p>
          <p className="text-xs text-gray-500 mt-1">/ {data?.totalOrders || 0} tổng đơn</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <Clock size={18} />
            <span className="text-sm">Đơn chờ thanh toán</span>
          </div>
          <p className="text-3xl font-bold text-yellow-500">{data?.pendingOrders || 0}</p>
          <p className="text-xs text-gray-500 mt-1">Cần theo dõi</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <Wallet size={18} />
            <span className="text-sm">Giá trị TB/đơn</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{formatShortCurrency(data?.averageOrder || 0)}đ</p>
          <p className="text-xs text-gray-500 mt-1">Đơn đã thanh toán</p>
        </div>
      </div>

      {/* Payout quick stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center shrink-0">
            <CheckCircle2 size={22} className="text-green-600" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-gray-500">Đã rút</p>
            <p className="text-xl font-bold text-gray-900">{formatCurrency(totalPaid)}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center shrink-0">
            <Loader2 size={22} className="text-orange-600" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-gray-500">Đang xử lý</p>
            <p className="text-xl font-bold text-gray-900">{formatCurrency(totalPendingPayout)}</p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Doanh thu theo {period === 'year' ? 'tháng' : 'ngày'}</h3>
          <span className="text-sm text-gray-500">
            Tổng: <span className="font-bold text-[#FF6436]">{formatCurrency(data?.totalRevenue || 0)}</span>
          </span>
        </div>
        <div className="h-64 flex items-end gap-1.5">
          {chartData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
              Chưa có dữ liệu doanh thu trong kỳ này
            </div>
          ) : chartData.map((c, i) => (
            <motion.div
              key={c.date}
              initial={{ height: 0 }}
              animate={{ height: `${Math.max((c.value / maxVal) * 100, 2)}%` }}
              transition={{ delay: i * 0.02 }}
              className="flex-1 bg-gradient-to-t from-[#FF6436] to-[#FF8F66] rounded-t-md transition-all hover:opacity-80 relative group min-w-[6px]"
            >
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10 pointer-events-none">
                <div className="font-semibold">{formatCurrency(c.value * 1000000)}</div>
                <div className="text-[10px] opacity-80">{c.date}</div>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="flex justify-between mt-3 text-[10px] text-gray-400 overflow-hidden">
          {chartData.length > 0 && (
            <>
              <span>{chartData[0]?.date?.slice(5) || ''}</span>
              <span>{chartData[Math.floor(chartData.length / 2)]?.date?.slice(5) || ''}</span>
              <span>{chartData[chartData.length - 1]?.date?.slice(5) || ''}</span>
            </>
          )}
        </div>
      </div>

      {/* Payout history */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Lịch sử thanh toán</h3>
          <span className="text-sm text-gray-500">{payouts.length} yêu cầu</span>
        </div>
        {payouts.length === 0 ? (
          <div className="py-12 flex flex-col items-center text-gray-400">
            <Wallet size={40} className="opacity-30 mb-3" />
            <p className="text-sm">Chưa có yêu cầu rút tiền nào</p>
          </div>
        ) : (
          <div className="space-y-3">
            {payouts.map((payout) => {
              const statusInfo = {
                pending: { label: 'Chờ duyệt', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
                approved: { label: 'Đã duyệt', color: 'bg-blue-100 text-blue-700', icon: CheckCircle2 },
                processing: { label: 'Đang xử lý', color: 'bg-indigo-100 text-indigo-700', icon: Loader2 },
                completed: { label: 'Đã thanh toán', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
                rejected: { label: 'Bị từ chối', color: 'bg-red-100 text-red-700', icon: TrendingDown },
              }[payout.status] || { label: payout.status, color: 'bg-gray-100 text-gray-700', icon: Clock };
              const Icon = statusInfo.icon;
              return (
                <div key={payout.id} className="flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors rounded-xl">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shrink-0 shadow-sm">
                      <Wallet size={18} className="text-[#FF6436]" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900">{formatCurrency(payout.amount)}</p>
                      <p className="text-xs text-gray-500">
                        {formatDate(payout.paidAt || payout.createdAt)} · {payout.method}
                      </p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 ${statusInfo.color}`}>
                    <Icon size={12} />
                    {statusInfo.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
}