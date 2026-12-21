package com.vintravel.modules.partners.dto;

/**
 * Summary số liệu cho admin dashboard badge / overview.
 *
 * <p>Cấu trúc:
 * <ul>
 *   <li><b>pending</b>: số đơn đang chờ admin duyệt → dùng cho badge sidebar.</li>
 *   <li><b>approved</b>: số đơn đã được duyệt thành công.</li>
 *   <li><b>rejected</b>: số đơn đã bị từ chối.</li>
 *   <li><b>total</b>: tổng số đơn đăng ký đã nhận (mọi trạng thái).</li>
 * </ul>
 */
public record RegistrationSummaryDTO(
    long pending,
    long approved,
    long rejected,
    long total
) {}
