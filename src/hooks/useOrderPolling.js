import { useEffect, useRef, useState, useCallback } from 'react';
import { bookingService } from '../services/api';

/**
 * Auto-refetch GET /orders theo interval (mặc đá»‹nh 12s) với pause khi tab ẩn.
 *
 * - params: object truyền vào backend ({ status, page, size, sort, from, to, ... })
 * - intervalMs: chu kỳ polling, mặc đá»‹nh 12000ms
 * - enabled: bật/tắt polling (vd khi chưa login)
 *
 * Trả về:
 *   - data: Page<OrderDTO> (Spring Page format: { content, totalElements, totalPages, number, size })
 *           hoặc null trong lúc chờ lần đầu.
 *   - loading: true cho tới khi có response đầu tiên.
 *   - error: message lỗi (null nếu OK).
 *   - refresh(): gọi thủ công đá»ƒ fetch lại ngay (vd khi bấm nút "Làm mới").
 */
export function useOrderPolling({
  params = {},
  intervalMs = 12000,
  enabled = true,
} = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const tickRef = useRef(null);
  const aliveRef = useRef(true);

  const fetchOnce = useCallback(async () => {
    try {
      const r = await bookingService.listOrders(params);
      if (!aliveRef.current) return;
      if (r && r.success) {
        setData(r.data);
        setError(null);
      } else {
        setError(r?.error || 'Lỗi tải danh sách đơn');
      }
    } catch (e) {
      if (!aliveRef.current) return;
      setError(e?.message || 'Lỗi kết nối máy chủ');
    } finally {
      if (aliveRef.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(params)]);

  useEffect(() => {
    aliveRef.current = true;
    if (!enabled) {
      aliveRef.current = false;
      setLoading(false);
      return undefined;
    }

    const stop = () => {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
    const start = () => {
      stop();
      tickRef.current = setInterval(fetchOnce, intervalMs);
    };
    const onVisibility = () => {
      if (typeof document === 'undefined') return;
      if (document.visibilityState === 'visible') {
        fetchOnce();
        start();
      } else {
        stop();
      }
    };

    fetchOnce();
    start();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      aliveRef.current = false;
      stop();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    };
  }, [enabled, intervalMs, fetchOnce]);

  return { data, loading, error, refresh: fetchOnce };
}
