import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search, Filter, RefreshCw, History, Flag, DollarSign, CheckCircle2,
  XCircle, Edit2, Trash2, User as UserIcon, ChevronDown,
} from 'lucide-react';
import { PageHeader, Button, EmptyState, StatCard } from '../../components/common';
import { adminService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';

const ACTION_META = {
  refund: {
    label: 'Hoàn tiền',
    icon: DollarSign,
    color: 'text-orange-600 bg-orange-50',
  },
  service_approval: {
    label: 'Duyệt dịch vụ',
    icon: Flag,
    color: 'text-blue-600 bg-blue-50',
  },
  user_status: {
    label: 'Trạng thái user',
    icon: UserIcon,
    color: 'text-purple-600 bg-purple-50',
  },
  partner_status: {
    label: 'Trạng thái partner',
    icon: UserIcon,
    color: 'text-green-600 bg-green-50',
  },
  voucher: {
    label: 'Voucher',
    icon: Edit2,
    color: 'text-pink-600 bg-pink-50',
  },
  banner: {
    label: 'Banner',
    icon: Edit2,
    color: 'text-cyan-600 bg-cyan-50',
  },
  guide: {
    label: 'Cẩm nang',
    icon: Edit2,
    color: 'text-indigo-600 bg-indigo-50',
  },
};

const ACTION_TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'refund', label: 'Hoàn tiền' },
  { key: 'service_approval', label: 'Duyệt dịch vụ' },
];

export default function AdminAuditLog() {
  const dispatch = useDispatch();
  const [isLoading, setIsLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [actionTab, setActionTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const res = await adminService.getAuditLog({
        action: actionTab,
        search: searchTerm,
      });
      if (res.success) setLogs(res.data || []);
    } catch {
      dispatch(showToast({ type: 'error', message: 'Không tải được nhật ký' }));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchLogs, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionTab]);

  useEffect(() => {
    const t = setTimeout(fetchLogs, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const stats = useMemo(() => {
    const today = new Date().toDateString();
    return {
      total: logs.length,
      today: logs.filter((l) => new Date(l.timestamp).toDateString() === today).length,
      refunds: logs.filter((l) => l.action === 'refund').length,
      approvals: logs.filter((l) => l.action === 'service_approval').length,
    };
  }, [logs]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Nhật ký hoạt động"
        subtitle={`${stats.total} hoạt động · ${stats.today} hôm nay`}
        actions={
          <Button variant="outline" onClick={fetchLogs}>
            <RefreshCw size={16} /> Làm mới
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Tổng hoạt động" value={stats.total} icon={<History className="text-[#0A68FF]" />} />
        <StatCard label="Hôm nay" value={stats.today} icon={<History className="text-green-500" />} />
        <StatCard label="Hoàn tiền" value={stats.refunds} icon={<DollarSign className="text-orange-500" />} />
        <StatCard label="Duyệt dịch vụ" value={stats.approvals} icon={<Flag className="text-blue-500" />} />
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl p-2 shadow-sm flex gap-1 overflow-x-auto">
        {ACTION_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActionTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${
              actionTab === tab.key
                ? 'bg-[#0A68FF] text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Tìm theo chi tiết, actor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A68FF]/20"
          />
        </div>
      </div>

      {/* Log timeline */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0A68FF]" />
        </div>
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<History className="w-12 h-12" />}
          title="Chưa có hoạt động nào"
          description="Các thao tác duyệt, hoàn tiền, chỉnh sửa sẽ được ghi log tại đây"
        />
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="space-y-3">
            {logs.map((log) => {
              const meta = ACTION_META[log.action] || {
                label: log.action,
                icon: Edit2,
                color: 'text-gray-600 bg-gray-50',
              };
              const Icon = meta.icon;
              return (
                <motion.div
                  key={log.id}
                  layout
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-3 p-3 hover:bg-gray-50 rounded-xl transition-colors border border-gray-100"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.color}`}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1 flex-wrap">
                      <p className="font-semibold text-gray-900 text-sm">{log.detail}</p>
                      <span className="text-xs text-gray-500 shrink-0">
                        {new Date(log.timestamp).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <UserIcon size={12} /> {log.actor}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 font-medium">
                        {meta.label}
                      </span>
                      {log.targetId && (
                        <span className="font-mono text-gray-400">
                          #{log.targetId.slice(-8)}
                        </span>
                      )}
                    </div>
                    {log.meta && Object.keys(log.meta).length > 0 && (
                      <div className="mt-2 p-2 bg-gray-50 rounded-lg">
                        <pre className="text-xs text-gray-600 whitespace-pre-wrap break-all">
                          {JSON.stringify(log.meta, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Note */}
      {logs.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700">
          ℹ️ Nhật ký lưu tối đa 500 hoạt động gần nhất. Các hoạt động cũ hơn sẽ tự động được xoá.
        </div>
      )}
    </motion.div>
  );
}
