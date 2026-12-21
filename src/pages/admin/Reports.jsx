import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Download, Calendar, TrendingUp, TrendingDown, Users, Briefcase, ShoppingBag, DollarSign, Target } from 'lucide-react';
import { PageHeader, Button } from '../../components/common';
import { adminService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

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

export default function AdminReports() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [period, setPeriod] = useState('month');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      try {
        const res = await adminService.getDashboard({ period });
        if (res.success) setStats(res.data);
      } catch {
        dispatch(showToast({ type: 'error', message: 'Lỗi tải dữ liệu' }));
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, [period, dispatch]);

  const chartData = useMemo(() => {
    const items = stats?.revenue?.chartData || [];
    return items.map((d) => ({ date: d.date, value: Number(d.value) / 1000000 })); // triệu
  }, [stats]);

  const maxVal = Math.max(...(chartData.length ? chartData.map((c) => c.value) : [1]), 1);
  const growth = stats?.revenue?.growth || 0;
  const topPartners = stats?.partnersTop?.topPartners || [];
  const conversions = stats?.conversions || { rate: 0, total: 0, successful: 0 };

  const handleExport = () => {
    if (!stats) return;
    const chartRows = (stats.revenue?.chartData || [])
      .map((c) => `${c.date},${c.value}`).join('\n');
    const csv = [
      ['BÁO CÁO TỔNG HỢP', `Kỳ: ${period}`, `Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}`],
      [],
      ['CHỈ SỐ', 'GIÁ TRỊ'],
      ['Doanh thu tổng', formatCurrency(stats.revenue?.total || 0)],
      ['Tăng trưởng', `${growth}%`],
      ['Tổng người dùng', stats.users?.total || 0],
      ['Người dùng mới (7 ngày)', stats.users?.newThisWeek || 0],
      ['Đối tác đã duyệt', stats.partners?.approved || 0],
      ['Đối tác chờ duyệt', stats.partners?.pending || 0],
      ['Tổng đơn hàng', stats.orders?.total || 0],
      ['Đơn hoàn thành', stats.orders?.completed || 0],
      ['Đơn đã hủy', stats.orders?.cancelled || 0],
      ['Tỷ lệ chuyển đổi', `${conversions.rate}%`],
      ['Số booking thành công', conversions.successful || 0],
      [],
      ['TOP ĐỐI TÁC'],
      ['Tên', 'Doanh thu', 'Đơn hàng', 'Số dịch vụ'],
      ...(topPartners || []).map((p) => [p.name, p.revenue || 0, p.orders || 0, p.services || 0].join(',')),
      [],
      ['DOANH THU THEO THỜI GIAN'],
      ['Ngày', 'Doanh thu'],
      chartRows,
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `report_${period}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    dispatch(showToast({ type: 'success', message: 'Đã xuất báo cáo' }));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A68FF]" />
      </div>
    );
  }

  const periodLabel = period === 'week' ? 'tuần' : period === 'month' ? 'tháng' : period === 'quarter' ? 'quý' : 'năm';

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Báo cáo"
        subtitle="Thống kê và phân tích hệ thống"
        actions={
          <Button onClick={handleExport} className="bg-[#0A68FF]">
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
              period === p.key ? 'bg-[#0A68FF] text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-[#0A68FF] to-[#003399] text-white rounded-2xl p-6 shadow-md shadow-blue-500/20">
          <div className="flex items-center gap-2 text-white/80 mb-2">
            <DollarSign size={18} />
            <span className="text-sm">Doanh thu {periodLabel}</span>
          </div>
          <p className="text-2xl font-bold">{formatCurrency(stats?.revenue?.total || 0)}</p>
          <p className={`text-xs mt-1 inline-flex items-center gap-1 ${growth >= 0 ? 'text-green-300' : 'text-red-300'}`}>
            {growth >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {growth >= 0 ? '+' : ''}{growth}% so với kỳ trước
          </p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <Users size={18} />
            <span className="text-sm">Tổng người dùng</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.users?.total || 0}</p>
          <p className="text-xs text-green-600 mt-1">+{stats?.users?.newThisWeek || 0} tuần này</p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <Briefcase size={18} />
            <span className="text-sm">Đối tác</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.partners?.total || 0}</p>
          <p className="text-xs text-gray-500 mt-1">
            {stats?.partners?.approved || 0} hoạt động · {stats?.partners?.pending || 0} chờ duyệt
          </p>
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 text-gray-500 mb-2">
            <ShoppingBag size={18} />
            <span className="text-sm">Tổng đơn hàng</span>
          </div>
          <p className="text-3xl font-bold text-gray-900">{stats?.orders?.total || 0}</p>
          <p className="text-xs text-gray-500 mt-1">
            {stats?.orders?.completed || 0} hoàn thành · {stats?.orders?.cancelled || 0} hủy
          </p>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Doanh thu theo {period === 'year' ? 'tháng' : 'ngày'}</h3>
            <p className="text-sm text-gray-500 mt-1">
              Tổng: <span className="font-bold text-[#0A68FF]">{formatCurrency(stats?.revenue?.total || 0)}</span>
              {' · '}
              <span className="text-gray-400">{stats?.revenue?.chartData?.length || 0} điểm dữ liệu</span>
            </p>
          </div>
        </div>
        <div className="h-64 flex items-end gap-1.5">
          {chartData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
              Chưa có dữ liệu trong kỳ này
            </div>
          ) : chartData.map((c, i) => (
            <motion.div
              key={c.date}
              initial={{ height: 0 }}
              animate={{ height: `${(c.value / maxVal) * 100}%` }}
              transition={{ delay: i * 0.02 }}
              className="flex-1 bg-gradient-to-t from-[#0A68FF] to-[#4080FF] rounded-t-md transition-all hover:opacity-80 relative group min-w-[4px]"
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

      {/* Two column: Top partners + Conversion + Service breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top partners */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top đối tác doanh thu</h3>
          {topPartners.length === 0 ? (
            <div className="py-12 flex flex-col items-center text-gray-400">
              <Briefcase size={40} className="opacity-30 mb-3" />
              <p className="text-sm">Chưa có đơn hàng thanh toán nào</p>
            </div>
          ) : (
            <div className="space-y-4">
              {topPartners.map((partner, i) => (
                <div key={partner.id} className="flex items-center gap-4 group">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                    i === 0 ? 'bg-yellow-100 text-yellow-700' :
                    i === 1 ? 'bg-gray-200 text-gray-700' :
                    i === 2 ? 'bg-orange-100 text-orange-700' :
                    'bg-blue-100 text-blue-600'
                  }`}>
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{partner.name}</p>
                    <p className="text-xs text-gray-500">{partner.services} dịch vụ · {partner.orders} đơn</p>
                  </div>
                  <span className="font-bold text-green-600 shrink-0">
                    {formatCurrency(partner.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Conversion rate */}
        <div className="bg-white rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Tỷ lệ chuyển đổi</h3>
          <div className="flex items-center justify-center h-48">
            <div className="relative w-40 h-40">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="80" cy="80" r="70" stroke="#E5E7EB" strokeWidth="18" fill="none" />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="#0A68FF"
                  strokeWidth="18"
                  fill="none"
                  strokeDasharray={`${(conversions.rate || 0) * 4.4} 440`}
                  strokeLinecap="round"
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Target size={20} className="text-[#0A68FF] mb-1" />
                <span className="text-3xl font-bold text-gray-900">{conversions.rate}%</span>
                <span className="text-xs text-gray-500 mt-0.5">Booking thành công</span>
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 pt-4 border-t border-gray-100">
            <div>
              <p className="text-xs text-gray-500">Tổng booking</p>
              <p className="text-lg font-bold text-gray-900">{conversions.total}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Thành công</p>
              <p className="text-lg font-bold text-green-600">{conversions.successful}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Service breakdown */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Phân bố dịch vụ</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {[
            { key: 'hotels', name: 'Khách sạn', color: 'bg-blue-500' },
            { key: 'tours', name: 'Tour', color: 'bg-green-500' },
            { key: 'activities', name: 'Hoạt động', color: 'bg-purple-500' },
            { key: 'combos', name: 'Combo', color: 'bg-orange-500' },
            { key: 'transports', name: 'Vận chuyển', color: 'bg-pink-500' },
          ].map((t) => {
            const count = stats?.services?.[t.key] || 0;
            const total = stats?.services?.total || 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={t.key} className="border border-gray-100 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`w-2 h-2 rounded-full ${t.color}`} />
                  <span className="text-xs text-gray-600">{t.name}</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">{count}</p>
                <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full ${t.color} transition-all`} style={{ width: `${pct}%` }} />
                </div>
                <p className="text-[10px] text-gray-400 mt-1">{pct}% tổng</p>
              </div>
            );
          })}
          <div className="border border-gray-100 rounded-xl p-4 bg-blue-50/50">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-[#0A68FF]" />
              <span className="text-xs text-gray-700 font-medium">Tổng</span>
            </div>
            <p className="text-2xl font-bold text-[#0A68FF]">{stats?.services?.total || 0}</p>
            <p className="text-[10px] text-gray-500 mt-2">dịch vụ đang có</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}