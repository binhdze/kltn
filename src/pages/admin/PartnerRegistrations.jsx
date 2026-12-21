import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Search, RefreshCw, Eye, CheckCircle, XCircle, Trash2,
  Building2, Mail, FileText, Download, ExternalLink,
  Filter, Calendar, AlertCircle, Clock, Inbox,
} from 'lucide-react';
import { PageHeader, Button, StatusBadge, ConfirmDialog } from '../../components/common';
import { adminRegistrationService } from '../../services/api';
import { showToast } from '../../store/slices/toastSlice';
import { useDispatch } from 'react-redux';
import httpClient from '../../services/httpClient';

async function openPrivateLicense(event, url, filename, onError) {
  const path = new URL(url, window.location.origin).pathname;
  if (!path.startsWith('/api/files/partner-licenses/')) return;
  event.preventDefault();
  const tab = filename ? null : window.open('about:blank', '_blank');
  if (tab) tab.opener = null;
  try {
    const response = await httpClient.get(path.slice('/api'.length), { responseType: 'blob' });
    const objectUrl = URL.createObjectURL(response.data);
    if (tab) {
      tab.location.replace(objectUrl);
    } else {
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename || 'giay-phep-kinh-doanh';
      link.click();
    }
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  } catch {
    tab?.close();
    onError();
  }
}

// ============================================================
//  Admin: Partner Registrations queue
// ============================================================
// Màn quản lý đơn đăng ký đối tác (Flow B):
//  - Danh sách phân trang, lọc theo status
//  - Modal xem chi tiết (file giấy phép, thông tin đầy đủ)
//  - Modal duyệt / từ chối (kèm lý do  → gửi email cho partner)
//  - Modal xóa đơn pending (cũng xóa file trên Cloudinary)

const STATUS_TABS = [
  { value: 'all',       label: 'Tất cả',     color: 'bg-gray-500' },
  { value: 'pending',   label: 'Chờ duy!t',  color: 'bg-yellow-500' },
  { value: 'approved',  label: 'Đã duy!t',   color: 'bg-green-500' },
  { value: 'rejected',  label: 'Bị từ chối', color: 'bg-red-500' },
];

const CATEGORY_LABELS = {
  hotel:      'Khách sạn & Resort',
  tour:       'Tour du l9ch',
  activity:   'Hoạt động & Trải nghiệm',
  transport:  'Vận chuyển',
  restaurant: 'Nhà hàng',
  combo:      'Combo',
};

function formatDate(s) {
  if (!s) return '—';
  try {
    return new Date(s).toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return s;
  }
}

function formatFileSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export default function AdminPartnerRegistrations() {
  const dispatch = useDispatch();

  // Data
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [summary, setSummary] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [detailTarget, setDetailTarget] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [rejectModal, setRejectModal] = useState({ open: false, target: null, reason: '' });
  const [approveModal, setApproveModal] = useState({ open: false, target: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, target: null });

  // ============================ Fetch ============================

  const fetchList = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminRegistrationService.list({
        status: statusFilter,
        page,
        size,
      });
      if (res?.success) {
        // BE trả về { items, total, page, size, totalPages }
        const payload = res.data || res;
        const list = payload.items || payload.data || payload.content || (Array.isArray(payload) ? payload : []);
        setItems(list);
        setTotal(payload.total ?? list.length);
        setTotalPages(payload.totalPages ?? 1);
      } else {
        dispatch(showToast({
          type: 'error',
          message: res?.error?.message || 'Không tải được danh sách đơn đăng ký',
        }));
        setItems([]);
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi kết nối: ' + (e?.message || '') }));
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, page, size, dispatch]);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await adminRegistrationService.getSummary();
      if (res?.success) {
        setSummary(res.data || res);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => { fetchList(); }, [fetchList]);
  useEffect(() => { fetchSummary(); }, [fetchSummary]);

  // Re-fetch summary sau mỗi action
  const refreshAll = () => { fetchList(); fetchSummary(); };

  // ============================ Derived ============================

  const filtered = useMemo(() => {
    if (!searchTerm.trim()) return items;
    const s = searchTerm.trim().toLowerCase();
    return items.filter((it) =>
      (it.companyName || '').toLowerCase().includes(s) ||
      (it.taxCode || '').toLowerCase().includes(s) ||
      (it.accountEmail || '').toLowerCase().includes(s) ||
      (it.representativeName || '').toLowerCase().includes(s) ||
      (it.representativePhone || '').toLowerCase().includes(s)
    );
  }, [items, searchTerm]);

  // ============================ Actions ============================

  const handleViewDetail = async (target) => {
    setDetailTarget(target);
    setDetailLoading(true);
    try {
      const res = await adminRegistrationService.getDetail(target.publicId);
      if (res?.success) {
        setDetailTarget(res.data || target);
      }
    } catch {
      // keep basic info from list
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApprove = async () => {
    const { target } = approveModal;
    if (!target) return;
    try {
      const res = await adminRegistrationService.approve(target.publicId);
      if (res?.success) {
        dispatch(showToast({
          type: 'success',
          message: `Đã duyệt ${target.companyName}. Email thông báo đã gửi tới đối tác.`,
        }));
        setApproveModal({ open: false, target: null });
        refreshAll();
      } else {
        dispatch(showToast({
          type: 'error',
          message: res?.error?.message || 'Duy!t thất bại',
        }));
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi: ' + (e?.message || '') }));
    }
  };

  const handleReject = async () => {
    const { target, reason } = rejectModal;
    if (!target) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      dispatch(showToast({ type: 'error', message: 'Vui lòng nhập lý do từ chối' }));
      return;
    }
    try {
      const res = await adminRegistrationService.reject(target.publicId, trimmed);
      if (res?.success) {
        dispatch(showToast({
          type: 'success',
          message: `Đã từ chối ${target.companyName}. Email kèm lý do đã được gửi.`,
        }));
        setRejectModal({ open: false, target: null, reason: '' });
        refreshAll();
      } else {
        dispatch(showToast({
          type: 'error',
          message: res?.error?.message || 'Từ chối thất bại',
        }));
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi: ' + (e?.message || '') }));
    }
  };

  const handleDelete = async () => {
    const { target } = deleteModal;
    if (!target) return;
    try {
      const res = await adminRegistrationService.cancel(target.publicId);
      if (res?.success) {
        dispatch(showToast({ type: 'success', message: `Đã xóa đơn của ${target.companyName}` }));
        setDeleteModal({ open: false, target: null });
        refreshAll();
      } else {
        dispatch(showToast({
          type: 'error',
          message: res?.error?.message || 'Xóa thất bại',
        }));
      }
    } catch (e) {
      dispatch(showToast({ type: 'error', message: 'Lỗi: ' + (e?.message || '') }));
    }
  };

  // ============================ Render ============================

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <PageHeader
        title="Đơn đăng ký đối tác"
        subtitle={`Quản lý các đơn đăng ký mới — chờ admin duyệt trước khi kích hoạt`}
        actions={
          <Button onClick={refreshAll} className="bg-white border border-gray-200 text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-50)]">
            <RefreshCw size={18} /> Làm m:i
          </Button>
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Chờ duy!t"
          value={summary.pending || 0}
          icon={Clock}
          color="bg-yellow-500"
        />
        <StatCard
          label="Đã duy!t"
          value={summary.approved || 0}
          icon={CheckCircle}
          color="bg-green-500"
        />
        <StatCard
          label="Tổng đơn"
          value={summary.total || total}
          icon={Inbox}
          color="bg-blue-500"
        />
        <StatCard
          label="Bị từ chối"
          value={summary.rejected || 0}
          icon={XCircle}
          color="bg-red-500"
        />
        <StatCard
          label="Trang hi!n tại"
          value={`${page + 1}/${totalPages}`}
          icon={Filter}
          color="bg-purple-500"
        />
      </div>

      {/* Filter bar */}
      <div className="vt-card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Status tabs */}
          <div className="md:col-span-2 flex gap-2 flex-wrap">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => { setStatusFilter(tab.value); setPage(0); }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  statusFilter === tab.value
                    ? `${tab.color} text-white`
                    : 'bg-[var(--color-neutral-50)] text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-100)]'
                }`}
              >
                {tab.label}
                {tab.value === 'pending' && summary.pending > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-white/30">
                    {summary.pending}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-disabled)]" size={20} />
            <input
              type="text"
              placeholder="Tìm theo tên công ty, MST, email, SĐT..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="vt-card !p-0 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-[var(--color-text-tertiary)]">
            Không có đơn đăng ký nào{searchTerm && ' khớp với từ khóa'}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[var(--color-neutral-50)] border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[var(--color-text-secondary)]">Công ty</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[var(--color-text-secondary)]">Người đại diện</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[var(--color-text-secondary)]">Liên hệ</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-[var(--color-text-secondary)]">Trạng thái</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[var(--color-text-secondary)]">Ngày tạo</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-[var(--color-text-secondary)]">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((it) => (
                  <tr key={it.publicId} className="hover:bg-[var(--color-neutral-50)]">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-500 text-white flex items-center justify-center font-bold">
                          {(it.companyName || '?').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-[var(--color-text-primary)]">{it.companyName}</p>
                          <div className="flex items-center gap-2 text-xs text-[var(--color-text-tertiary)]">
                            <span>{CATEGORY_LABELS[it.category] || it.category}</span>
                            {it.taxCode && (
                              <>
                                <span>•</span>
                                <span className="font-mono">MST {it.taxCode}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-[var(--color-text-primary)]">{it.representativeName}</p>
                      <p className="text-xs text-[var(--color-text-tertiary)]">{it.representativePhone}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-[var(--color-text-secondary)] truncate max-w-[180px]">
                        {it.representativeEmail || it.accountEmail}
                      </p>
                      <p className="text-xs text-[var(--color-text-tertiary)]">{it.city || '—'}</p>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <StatusBadge status={it.status} size="sm" />
                      {it.hasLicense && (
                        <span className="ml-1 inline-flex items-center text-xs text-green-600" title="Đã upload giấy phép">
                          <FileText size={12} className="mr-0.5" />
                          có file
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-[var(--color-text-secondary)]">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={14} className="text-[var(--color-text-disabled)]" />
                        {formatDate(it.createdAt)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleViewDetail(it)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="Xem chi tiết"
                        >
                          <Eye size={18} />
                        </button>
                        {it.status === 'pending' && (
                          <>
                            <button
                              onClick={() => setApproveModal({ open: true, target: it })}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                              title="Duy!t"
                            >
                              <CheckCircle size={18} />
                            </button>
                            <button
                              onClick={() => setRejectModal({ open: true, target: it, reason: '' })}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                              title="Từ chối"
                            >
                              <XCircle size={18} />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => setDeleteModal({ open: true, target: it })}
                          className="p-2 text-[var(--color-text-tertiary)] hover:bg-[var(--color-neutral-100)] rounded-lg"
                          title="Xóa đơn"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between vt-card">
          <p className="text-sm text-[var(--color-text-tertiary)]">
            Hiển thị <strong>{page * size + 1}</strong>–
            <strong>{Math.min((page + 1) * size, total)}</strong> / <strong>{total}</strong> đơn
          </p>
          <div className="flex items-center gap-2">
            <Button
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="bg-white border border-gray-200 text-[var(--color-text-secondary)] disabled:opacity-40"
            >
              Trư:c
            </Button>
            <span className="px-3 text-sm text-[var(--color-text-secondary)]">
              Trang {page + 1} / {totalPages}
            </span>
            <Button
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="bg-white border border-gray-200 text-[var(--color-text-secondary)] disabled:opacity-40"
            >
              Sau
            </Button>
          </div>
        </div>
      )}

      {/* ============== Detail Modal ============== */}
      {detailTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setDetailTarget(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500 text-white flex items-center justify-center font-bold">
                  {(detailTarget.companyName || '?').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--color-text-primary)]">{detailTarget.companyName}</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <StatusBadge status={detailTarget.status} size="sm" />
                    <span className="text-xs text-[var(--color-text-tertiary)]">
                      {CATEGORY_LABELS[detailTarget.category] || detailTarget.category}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setDetailTarget(null)}
                className="p-2 hover:bg-[var(--color-neutral-100)] rounded-lg text-[var(--color-text-tertiary)]"
              >
                S"
              </button>
            </div>

            {detailLoading ? (
              <div className="flex items-center justify-center h-48">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
              </div>
            ) : (
              <div className="p-6 space-y-6">
                {/* Company info */}
                <Section title="Thông tin doanh nghi!p" icon={Building2}>
                  <InfoRow label="Tên công ty" value={detailTarget.companyName} />
                  <InfoRow label="Mã số thuế" value={detailTarget.taxCode} mono />
                  <InfoRow label="Loại hình" value={CATEGORY_LABELS[detailTarget.category] || detailTarget.category} />
                  <InfoRow label="Địa chỉ" value={detailTarget.address} />
                  <InfoRow label="Tỉnh/Thành phố" value={detailTarget.city} />
                  <InfoRow label="Website" value={detailTarget.website} link />
                </Section>

                {/* Representative */}
                <Section title="Người đại diện" icon={Building2}>
                  <InfoRow label="Họ tên" value={detailTarget.representativeName} />
                  <InfoRow label="Số điện thoại" value={detailTarget.representativePhone} />
                  <InfoRow label="Email" value={detailTarget.representativeEmail} link />
                </Section>

                {/* Account */}
                <Section title="Tài khoản đăng ký" icon={Mail}>
                  <InfoRow label="Email đăng nhập" value={detailTarget.email} link />
                  <InfoRow label="SĐT đăng nhập" value={detailTarget.phone} />
                  <InfoRow
                    label="Mật khẩu"
                    value={detailTarget.hasPassword ? '•••••• (đã đặt)' : '—'}
                  />
                </Section>

                {/* License file */}
                <Section title="Giấy phép kinh doanh" icon={FileText}>
                  {detailTarget.businessLicenseUrl ? (
                    <div className="space-y-2">
                      <InfoRow label="Tên file" value={detailTarget.businessLicenseFilename} />
                      <InfoRow label="Đ9nh dạng" value={detailTarget.businessLicenseMime} />
                      <InfoRow label="Dung lượng" value={formatFileSize(detailTarget.businessLicenseSize)} />
                      <div className="flex gap-2 pt-2">
                        <a
                          href={detailTarget.businessLicenseUrl}
                          onClick={(event) => openPrivateLicense(event, detailTarget.businessLicenseUrl, null,
                            () => dispatch(showToast({ type: 'error', message: 'Không mở được giấy phép.' })))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 text-sm"
                        >
                          <ExternalLink size={14} /> Mx file
                        </a>
                        <a
                          href={detailTarget.businessLicenseUrl}
                          onClick={(event) => openPrivateLicense(event, detailTarget.businessLicenseUrl, detailTarget.businessLicenseFilename || 'giay-phep-kinh-doanh',
                            () => dispatch(showToast({ type: 'error', message: 'Không tải được giấy phép.' })))}
                          download={detailTarget.businessLicenseFilename}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--color-neutral-50)] text-[var(--color-text-secondary)] rounded-lg hover:bg-[var(--color-neutral-100)] text-sm"
                        >
                          <Download size={14} /> Tải xuống
                        </a>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-[var(--color-text-tertiary)] italic">Chưa upload giấy phép</p>
                  )}
                </Section>

                {/* Rejection reason */}
                {detailTarget.status === 'rejected' && detailTarget.rejectionReason && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <p className="text-xs font-bold text-red-700 uppercase tracking-wider mb-1.5">
                      Lý do từ chối
                    </p>
                    <p className="text-sm text-red-900 whitespace-pre-line">
                      {detailTarget.rejectionReason}
                    </p>
                  </div>
                )}

                {/* Audit */}
                <Section title="L9ch sử" icon={Calendar}>
                  <InfoRow label="Ngày tạo đơn" value={formatDate(detailTarget.createdAt)} />
                  {detailTarget.reviewedAt && (
                    <InfoRow label="Ngày duyệt/từ chối" value={formatDate(detailTarget.reviewedAt)} />
                  )}
                  <InfoRow label="Mã đơn (publicId)" value={detailTarget.publicId} mono />
                </Section>

                {/* Actions */}
                {detailTarget.status === 'pending' && (
                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => { setDetailTarget(null); setRejectModal({ open: true, target: detailTarget, reason: '' }); }}
                      className="px-4 py-2.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-sm font-medium"
                    >
                      <XCircle size={16} className="inline mr-1.5" /> Từ chối
                    </button>
                    <button
                      onClick={() => { setDetailTarget(null); setApproveModal({ open: true, target: detailTarget }); }}
                      className="px-4 py-2.5 bg-green-600 text-white hover:bg-green-700 rounded-lg text-sm font-medium"
                    >
                      <CheckCircle size={16} className="inline mr-1.5" /> Duyệt đối tác
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* ============== Approve Modal ============== */}
      <ConfirmDialog
        isOpen={approveModal.open}
        onClose={() => setApproveModal({ open: false, target: null })}
        onConfirm={handleApprove}
        title="Duyệt đối tác"
        message={
          approveModal.target
            ? `Duyệt đơn của "${approveModal.target.companyName}"? Tài khoản đối tác sẽ được kích hoạt và email thông báo sẽ được gửi tới người đại diện.`
            : ''
        }
        variant="info"
        confirmText="Duy!t & gửi email"
      />

      {/* ============== Reject Modal ============== */}
      {rejectModal.open && rejectModal.target && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setRejectModal({ open: false, target: null, reason: '' })}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                <XCircle className="text-red-600" size={22} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--color-text-primary)]">Từ chối đơn đăng ký</h2>
                <p className="text-sm text-[var(--color-text-tertiary)]">{rejectModal.target.companyName}</p>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 flex gap-2">
              <AlertCircle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-amber-800">
                Lý do sẽ được gửi qua email tới <strong>{rejectModal.target.representativeEmail || rejectModal.target.accountEmail}</strong>.
                Hãy viết rõ ràng để đối tác biết cần bổ sung gì.
              </p>
            </div>

            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1.5">
              Lý do từ chối <span className="text-red-500">*</span>
            </label>
            <textarea
              value={rejectModal.reason}
              onChange={(e) => setRejectModal((s) => ({ ...s, reason: e.target.value }))}
              placeholder="VD: Giấy phép kinh doanh b9 mờ/che, vui lòng chụp lại ảnh rõ nét hơn..."
              rows={6}
              maxLength={500}
              className="w-full px-4 py-3 border border-[var(--color-border-default)] rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 resize-none"
            />
            <p className="text-xs text-[var(--color-text-disabled)] mt-1 text-right">{rejectModal.reason.length}/500</p>

            <div className="flex items-center justify-end gap-3 mt-5">
              <button
                onClick={() => setRejectModal({ open: false, target: null, reason: '' })}
                className="px-4 py-2.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-100)] rounded-lg"
              >
                Hủy
              </button>
              <button
                onClick={handleReject}
                className="px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Xác nhận từ chối
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ============== Delete Modal ============== */}
      <ConfirmDialog
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, target: null })}
        onConfirm={handleDelete}
        title="Xóa đơn đăng ký"
        message={
          deleteModal.target
            ? `Xóa đơn của "${deleteModal.target.companyName}"? File giấy phép trên Cloudinary cũng sẽ bị xóa. Hành động này không thể hoàn tác.`
            : ''
        }
        variant="danger"
        confirmText="Xóa vĩnh vi&n"
      />
    </motion.div>
  );
}

// ======================== Sub-components ========================

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className={`${color} text-white rounded-lg p-4`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm opacity-90">{label}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
        </div>
        <Icon size={32} className="opacity-50" />
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Icon size={16} className="text-blue-600" />
        <h3 className="text-sm font-bold text-[var(--color-text-primary)] uppercase tracking-wider">{title}</h3>
      </div>
      <div className="space-y-2 bg-[var(--color-neutral-50)] rounded-lg p-4">{children}</div>
    </div>
  );
}

function InfoRow({ label, value, mono = false, link = false }) {
  let valEl;
  if (!value || value === '—') {
    valEl = <span className="text-[var(--color-text-disabled)] italic">—</span>;
  } else if (link) {
    valEl = (
      <a href={value.startsWith('http') ? value : `mailto:${value}`} className="text-blue-600 hover:underline">
        {value}
      </a>
    );
  } else {
    valEl = <span className={`text-[var(--color-text-primary)] ${mono ? 'font-mono' : ''}`}>{value}</span>;
  }
  return (
    <div className="flex items-start gap-3 text-sm">
      <span className="text-[var(--color-text-tertiary)] min-w-[120px]">{label}</span>
      <div className="flex-1 break-all">{valEl}</div>
    </div>
  );
}
