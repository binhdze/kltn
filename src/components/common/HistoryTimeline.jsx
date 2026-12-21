import {
  Clock, ChevronRight, Loader2, User, UserCog, UserCheck, Shield,
  CheckCircle2, XCircle, Send, EyeOff, RotateCcw, Edit3, Plus,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import { SERVICE_STATUS } from '../../constants/statuses';

/** Map role → icon + nhãn tiếng Việt */
const ROLE_META = {
  admin:   { Icon: Shield,    label: 'Quản trị viên', dotClass: 'bg-blue-500',   chipClass: 'bg-blue-50 text-blue-700' },
  partner: { Icon: UserCog,   label: 'Đối tác',      dotClass: 'bg-orange-500', chipClass: 'bg-orange-50 text-orange-700' },
  system:  { Icon: Shield,    label: 'Hệ thống',     dotClass: 'bg-gray-400',   chipClass: 'bg-gray-100 text-gray-600' },
  user:    { Icon: User,      label: 'Người dùng',   dotClass: 'bg-gray-400',   chipClass: 'bg-gray-100 text-gray-600' },
};

/** Map (old, new) → icon hành động + nhãn mô tả */
function getActionMeta(oldStatus, newStatus) {
  if (!oldStatus && newStatus === SERVICE_STATUS.PENDING) {
    return { Icon: Plus, label: 'Tạo mới & gửi duyệt', color: 'text-blue-600 bg-blue-50' };
  }
  if (oldStatus === SERVICE_STATUS.PENDING && newStatus === SERVICE_STATUS.ACTIVE) {
    return { Icon: CheckCircle2, label: 'Duyệt', color: 'text-green-600 bg-green-50' };
  }
  if (oldStatus === SERVICE_STATUS.PENDING && newStatus === SERVICE_STATUS.REJECTED) {
    return { Icon: XCircle, label: 'Từ chối', color: 'text-red-600 bg-red-50' };
  }
  if ((oldStatus === SERVICE_STATUS.ACTIVE || oldStatus === SERVICE_STATUS.INACTIVE)
      && newStatus === SERVICE_STATUS.PENDING) {
    return { Icon: Edit3, label: 'Sửa & gửi duyệt lại', color: 'text-blue-600 bg-blue-50' };
  }
  if (oldStatus === SERVICE_STATUS.ACTIVE && newStatus === SERVICE_STATUS.INACTIVE) {
    return { Icon: EyeOff, label: 'Tạm ẩn', color: 'text-yellow-700 bg-yellow-50' };
  }
  if (oldStatus === SERVICE_STATUS.INACTIVE && newStatus === SERVICE_STATUS.ACTIVE) {
    return { Icon: RotateCcw, label: 'Mở lại', color: 'text-green-600 bg-green-50' };
  }
  if (oldStatus === SERVICE_STATUS.REJECTED && newStatus === SERVICE_STATUS.PENDING) {
    return { Icon: Send, label: 'Gửi duyệt lại', color: 'text-blue-600 bg-blue-50' };
  }
  if (oldStatus === SERVICE_STATUS.DRAFT && newStatus === SERVICE_STATUS.PENDING) {
    return { Icon: Send, label: 'Gửi duyệt', color: 'text-blue-600 bg-blue-50' };
  }
  return { Icon: Edit3, label: 'Thay đổi trạng thái', color: 'text-gray-600 bg-gray-50' };
}

function formatRelative(date) {
  const d = new Date(date);
  const now = Date.now();
  const diff = (now - d.getTime()) / 1000;
  if (diff < 60) return 'Vừa xong';
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} ngày trước`;
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatExact(date) {
  return new Date(date).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function HistoryTimeline({
  history = [],
  loading = false,
  emptyText = 'Chưa có lịch sử',
  loadingText = 'Đang tải...',
  showActor = true,
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500 py-4">
        <Loader2 size={14} className="animate-spin" /> {loadingText}
      </div>
    );
  }

  if (history.length === 0) {
    return <p className="text-xs text-gray-400 italic">{emptyText}</p>;
  }

  return (
    <ol className="space-y-3.5 border-l-2 border-gray-200 ml-2">
      {history.map((h, idx) => {
        const roleKey = (h.changedByRole || 'system').toLowerCase();
        const role = ROLE_META[roleKey] || ROLE_META.system;
        const RoleIcon = role.Icon;
        const action = getActionMeta(h.oldStatus, h.newStatus);
        const ActionIcon = action.Icon;
        const actor = h.changedByName || h.changedBy || null;

        return (
          <li key={h.id || idx} className="relative pl-5">
            <span
              className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full ring-2 ring-white ${role.dotClass}`}
            />

            <div className="text-sm space-y-1.5">
              {/* Hành động (old → new) */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${action.color}`}>
                  <ActionIcon size={12} />
                  {action.label}
                </span>
                {h.oldStatus && (
                  <>
                    <StatusBadge status={h.oldStatus} size="sm" />
                    <ChevronRight size={12} className="text-gray-400" />
                  </>
                )}
                <StatusBadge status={h.newStatus} size="sm" />
              </div>

              {/* Thời gian + actor */}
              <div className="flex items-center gap-2 flex-wrap text-xs text-gray-500">
                <Clock size={11} />
                <span title={formatExact(h.createdAt)}>{formatRelative(h.createdAt)}</span>
                <span className="text-gray-300">·</span>
                <span className="text-gray-400">{formatExact(h.createdAt)}</span>

                {showActor && (
                  <>
                    <span className="text-gray-300">·</span>
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded ${role.chipClass}`}>
                      <RoleIcon size={11} />
                      {actor ? (
                        <span className="font-medium">{actor}</span>
                      ) : (
                        <span>{role.label}</span>
                      )}
                    </span>
                  </>
                )}
              </div>

              {/* Lý do / ghi chú */}
              {h.reason && (
                <p className="text-xs text-gray-600 italic border-l-2 border-gray-200 pl-2">
                  "{h.reason}"
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}