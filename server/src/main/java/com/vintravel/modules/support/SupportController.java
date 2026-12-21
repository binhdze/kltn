package com.vintravel.modules.support;

import com.vintravel.common.api.ApiException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@Tag(name = "Support Ticket", description = "API quản lý phiếu hỗ trợ giữa User và Admin")
public class SupportController {

    private final SupportService service;

    public SupportController(SupportService service) {
        this.service = service;
    }

    @Operation(summary = "Tạo phiếu hỗ trợ mới (User/Partner)", description = "Tạo ticket mới với subject, category, body. Status mặc định = OPEN.")
    @PostMapping("/support/tickets")
    public SupportService.TicketView create(@RequestBody SupportService.CreateTicketRequest body) {
        return service.create(body);
    }

    @Operation(summary = "Danh sách phiếu hỗ trợ của tôi", description = "Trả về các ticket mà user hiện tại đã tạo.")
    @GetMapping("/support/tickets/me")
    public List<SupportService.TicketSummary> myTickets() {
        return service.myTickets();
    }

    @Operation(summary = "Chi tiết 1 phiếu hỗ trợ", description = "User chỉ xem được ticket của mình; Admin xem được tất cả. 403 nếu vi phạm.")
    @GetMapping("/support/tickets/{publicId}")
    public SupportService.TicketView get(@PathVariable String publicId) {
        return service.getTicket(publicId);
    }

    @Operation(summary = "User/Partner phản hồi ticket", description = "Gửi message mới vào ticket thread. Body chấp nhận `body` hoặc `content`.")
    @PostMapping("/support/tickets/{publicId}/reply")
    public SupportService.TicketView reply(@PathVariable String publicId,
                                           @RequestBody Map<String, String> body) {
        String content = body.get("body");
        if (content == null || content.isBlank()) content = body.get("content");
        if (content == null || content.isBlank()) {
            throw ApiException.badRequest("EMPTY_MESSAGE", "Nội dung tin nhắn không được trống");
        }
        return service.reply(publicId, content);
    }

    @Operation(summary = "Admin: danh sách tất cả ticket", description = "Chỉ role ADMIN mới truy cập được.")
    @GetMapping("/admin/support/tickets")
    public List<SupportService.TicketSummary> adminList() {
        return service.adminList();
    }

    @Operation(summary = "Admin: phản hồi ticket", description = "Gửi reply từ admin và tự động assign ticket cho admin đang đăng nhập nếu chưa có.")
    @PostMapping("/admin/support/tickets/{publicId}/reply")
    public SupportService.TicketView adminReply(@PathVariable String publicId,
                                                @RequestBody Map<String, String> body) {
        String content = body.get("body");
        if (content == null || content.isBlank()) content = body.get("content");
        if (content == null || content.isBlank()) {
            throw ApiException.badRequest("EMPTY_MESSAGE", "Nội dung phản hồi không được trống");
        }
        return service.adminReply(publicId, content);
    }

    @Operation(summary = "Admin: cập nhật trạng thái ticket", description = "Đổi status: OPEN, IN_PROGRESS, WAITING_FOR_USER, RESOLVED, CLOSED.")
    @PutMapping("/admin/support/tickets/{publicId}/status")
    public SupportService.TicketView adminUpdateStatus(@PathVariable String publicId,
                                                       @RequestBody Map<String, String> body) {
        String status = body.get("status");
        if (status == null || status.isBlank()) status = body.get("newStatus");
        if (status == null || status.isBlank()) {
            throw ApiException.badRequest("STATUS_REQUIRED", "Thiếu trạng thái");
        }
        SupportTicket.Status st;
        try {
            st = SupportTicket.Status.valueOf(status);
        } catch (IllegalArgumentException e) {
            throw ApiException.badRequest("INVALID_STATUS", "Trạng thái không hợp lệ: " + status);
        }
        return service.adminUpdateStatus(publicId, st);
    }
}
