package com.vintravel.modules.support;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.notifications.NotificationEntity;
import com.vintravel.modules.notifications.NotificationService;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class SupportService {

    private final SupportTicketRepository ticketRepo;
    private final SupportMessageRepository messageRepo;
    private final UserRepository userRepo;
    private final PartnerRepository partnerRepo;
    private final NotificationService notificationService;

    public SupportService(SupportTicketRepository ticketRepo,
                          SupportMessageRepository messageRepo,
                          UserRepository userRepo,
                          PartnerRepository partnerRepo,
                          NotificationService notificationService) {
        this.ticketRepo = ticketRepo;
        this.messageRepo = messageRepo;
        this.userRepo = userRepo;
        this.partnerRepo = partnerRepo;
        this.notificationService = notificationService;
    }

    // ============ User/Partner ============

    @Transactional
    public TicketView create(CreateTicketRequest req) {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        SupportTicket.SenderType senderType = resolveSenderType(uid);

        SupportTicket t = new SupportTicket();
        t.setPublicId(UUID.randomUUID().toString());
        t.setSenderId(uid);
        t.setSenderType(senderType);
        t.setSenderEmail(req.senderEmail());
        t.setSubject(req.subject());
        t.setCategory(req.category());
        t.setPriority(req.priority() != null ? req.priority() : SupportTicket.Priority.normal);
        t.setStatus(SupportTicket.Status.open);
        SupportTicket saved = ticketRepo.save(t);

        if (req.body() != null && !req.body().isBlank()) {
            SupportMessage m = new SupportMessage();
            m.setTicketId(saved.getId());
            m.setSenderId(uid);
            m.setSenderType(senderType == SupportTicket.SenderType.partner
                ? SupportMessage.SenderType.partner
                : SupportMessage.SenderType.user);
            m.setBody(req.body());
            messageRepo.save(m);
        }

        // === Notification cho tất cả admin có ticket mới ===
        try {
            User fromUser = userRepo.findById(uid).orElse(null);
            String title = "Phiếu hỗ trợ mới" + (fromUser != null ? " từ " + fromUser.getFullName() : "");
            String preview = (saved.getSubject() != null ? saved.getSubject() : "") +
                (req.body() != null && !req.body().isBlank()
                    ? " — " + (req.body().length() > 60 ? req.body().substring(0, 60) + "..." : req.body())
                    : "");
            // Gửi cho mỗi admin trong hệ thống
            List<User> admins = userRepo.findAll().stream()
                .filter(u -> u.getRole() == User.Role.admin).toList();
            for (User admin : admins) {
                notificationService.create(
                    admin.getId(),
                    NotificationEntity.RecipientRole.admin,
                    "SUPPORT_TICKET",
                    title,
                    preview,
                    "/admin/support/" + saved.getPublicId()
                );
            }
        } catch (Exception ignored) {}

        return getTicket(saved.getPublicId());
    }

    public List<TicketSummary> myTickets() {
        Long uid = CurrentUser.id();
        if (uid == null) throw ApiException.unauthorized("UNAUTHENTICATED", "Yêu cầu đăng nhập");
        return ticketRepo.findAllBySenderIdOrderByUpdatedAtDesc(uid).stream()
            .filter(t -> {
                try { SupportTicket.Status.valueOf(t.getStatus().name()); return true; }
                catch (Exception e) { return false; }
            })
            .map(this::toSummary).toList();
    }

    @Transactional
    public TicketView reply(String ticketPublicId, String body) {
        SupportTicket t = myOwnTicket(ticketPublicId);
        Long uid = CurrentUser.id();
        SupportMessage m = new SupportMessage();
        m.setTicketId(t.getId());
        m.setSenderId(uid);
        m.setSenderType(t.getSenderType() == SupportTicket.SenderType.partner
            ? SupportMessage.SenderType.partner
            : SupportMessage.SenderType.user);
        m.setBody(body);
        messageRepo.save(m);

        // === Notification cho admin đang assign (hoặc tất cả admin) ===
        try {
            String preview = body.length() > 80 ? body.substring(0, 80) + "..." : body;
            String title = "Phản hồi mới: " + (t.getSubject() != null ? t.getSubject() : "");
            List<User> admins = userRepo.findAll().stream()
                .filter(u -> u.getRole() == User.Role.admin).toList();
            for (User admin : admins) {
                notificationService.create(
                    admin.getId(),
                    NotificationEntity.RecipientRole.admin,
                    "SUPPORT_REPLY",
                    title,
                    preview,
                    "/admin/support/" + t.getPublicId()
                );
            }
        } catch (Exception ignored) {}
        return getTicket(ticketPublicId);
    }

    // ============ Admin ============

    public List<TicketSummary> adminList() {
        return ticketRepo.findAllByOrderByUpdatedAtDesc().stream()
            .filter(t -> {
                try { SupportTicket.Status.valueOf(t.getStatus().name()); return true; }
                catch (Exception e) { return false; }
            })
            .map(this::toSummary).toList();
    }

    public TicketView adminGet(String publicId) {
        return getTicket(publicId);
    }

    @Transactional
    public TicketView adminReply(String ticketPublicId, String body) {
        SupportTicket t = ticketRepo.findByPublicId(ticketPublicId)
            .orElseThrow(() -> ApiException.notFound("TICKET_NOT_FOUND", "Không tìm thấy"));
        SupportMessage m = new SupportMessage();
        m.setTicketId(t.getId());
        m.setSenderId(CurrentUser.id());
        m.setSenderType(SupportMessage.SenderType.admin);
        m.setBody(body);
        messageRepo.save(m);
        // Tự assign cho admin nếu chưa có
        if (t.getAssignedTo() == null) {
            t.setAssignedTo(CurrentUser.id());
            ticketRepo.save(t);
        }
        // === Notification cho user (ticket owner) ===
        try {
            String preview = body.length() > 80 ? body.substring(0, 80) + "..." : body;
            String title = "Hỗ trợ: " + (t.getSubject() != null ? t.getSubject() : "Phản hồi mới");
            notificationService.create(
                t.getSenderId(),
                NotificationEntity.RecipientRole.user,
                "SUPPORT_REPLY",
                title,
                preview,
                "/support/" + t.getPublicId()
            );
        } catch (Exception ignored) {}
        return getTicket(ticketPublicId);
    }

    @Transactional
    public TicketView adminUpdateStatus(String ticketPublicId, SupportTicket.Status status) {
        SupportTicket t = ticketRepo.findByPublicId(ticketPublicId)
            .orElseThrow(() -> ApiException.notFound("TICKET_NOT_FOUND", "Không tìm thấy"));
        SupportTicket.Status old = t.getStatus();
        t.setStatus(status);
        t.setAssignedTo(CurrentUser.id());
        ticketRepo.save(t);
        // === Notification cho user về status change ===
        try {
            String title = "Hỗ trợ: Cập nhật trạng thái";
            String body = "Phiếu \"" + (t.getSubject() != null ? t.getSubject() : ticketPublicId) +
                          "\" đã chuyển sang: " + status.name();
            notificationService.create(
                t.getSenderId(),
                NotificationEntity.RecipientRole.user,
                "STATUS_UPDATE",
                title,
                body,
                "/support/" + t.getPublicId()
            );
        } catch (Exception ignored) {}
        return getTicket(ticketPublicId);
    }

    // ============ helpers ============

    public TicketView getTicket(String publicId) {
        SupportTicket t = ticketRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("TICKET_NOT_FOUND", "Không tìm thấy"));
        // Chỉ chủ ticket hoặc admin được xem chi tiết
        if (!CurrentUser.isAdmin()) {
            Long uid = CurrentUser.id();
            if (uid == null || t.getSenderId() == null || !t.getSenderId().equals(uid)) {
                throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
            }
        }
        List<SupportMessage> msgs = messageRepo.findAllByTicketIdOrderByCreatedAtAsc(t.getId());
        enrichSender(t);
        // Enrich sender info cho từng message (để FE hiển thị tên admin/user)
        for (SupportMessage m : msgs) enrichMessageSender(m);
        return new TicketView(t, msgs);
    }

    private TicketSummary toSummary(SupportTicket t) {
        List<SupportMessage> msgs = messageRepo.findAllByTicketIdOrderByCreatedAtAsc(t.getId());
        SupportMessage last = msgs.isEmpty() ? null : msgs.get(msgs.size() - 1);
        enrichSender(t);
        return new TicketSummary(t, last);
    }

    /**
     * Enrich sender info (name/avatar) cho ticket để FE hiển thị đồng bộ.
     * User thường: lấy từ users. Partner: lấy companyName + logoUrl.
     * Đặt tên nhánh email fallback nếu không tìm thấy user (xóa tài khoản).
     */
    private void enrichSender(SupportTicket t) {
        if (t.getSenderId() == null) {
            t.setSenderName(t.getSenderEmail() != null ? t.getSenderEmail() : "Khách ẩn danh");
            return;
        }
        try {
            if (t.getSenderType() == SupportTicket.SenderType.partner) {
                Partner p = partnerRepo.findByUserId(t.getSenderId()).orElse(null);
                if (p != null) {
                    t.setSenderName(p.getCompanyName() != null ? p.getCompanyName() : "Đối tác");
                    t.setSenderAvatar(p.getLogoUrl());
                } else {
                    User u = userRepo.findById(t.getSenderId()).orElse(null);
                    t.setSenderName(u != null ? u.getFullName() : ("#" + t.getSenderId()));
                    t.setSenderAvatar(u != null ? u.getAvatarUrl() : null);
                }
            } else {
                User u = userRepo.findById(t.getSenderId()).orElse(null);
                if (u != null) {
                    t.setSenderName(u.getFullName());
                    t.setSenderAvatar(u.getAvatarUrl());
                    t.setSenderPublicId(u.getPublicId());
                } else {
                    t.setSenderName(t.getSenderEmail() != null ? t.getSenderEmail() : ("#" + t.getSenderId()));
                }
            }
        } catch (Exception e) {
            t.setSenderName(t.getSenderEmail() != null ? t.getSenderEmail() : ("#" + t.getSenderId()));
        }
    }

    /** Enrich sender cho từng message: hiển thị tên admin/user. */
    private void enrichMessageSender(SupportMessage m) {
        if (m.getSenderId() == null) return;
        try {
            if (m.getSenderType() == SupportMessage.SenderType.admin) {
                User u = userRepo.findById(m.getSenderId()).orElse(null);
                m.setSenderName(u != null ? u.getFullName() : "Hỗ trợ viên");
            } else if (m.getSenderType() == SupportMessage.SenderType.partner) {
                Partner p = partnerRepo.findByUserId(m.getSenderId()).orElse(null);
                m.setSenderName(p != null ? p.getCompanyName() : "Đối tác");
            } else {
                User u = userRepo.findById(m.getSenderId()).orElse(null);
                m.setSenderName(u != null ? u.getFullName() : "Khách");
            }
        } catch (Exception ignored) {}
    }

    private SupportTicket myOwnTicket(String publicId) {
        Long uid = CurrentUser.id();
        SupportTicket t = ticketRepo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("TICKET_NOT_FOUND", "Không tìm thấy"));
        if (!t.getSenderId().equals(uid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
        }
        return t;
    }

    private SupportTicket.SenderType resolveSenderType(Long uid) {
        return partnerRepo.findByUserId(uid)
            .map(p -> SupportTicket.SenderType.partner)
            .orElse(SupportTicket.SenderType.user);
    }

    public record CreateTicketRequest(
        String subject, String category, String senderEmail,
        SupportTicket.Priority priority, String body
    ) {}

    /**
     * FE render danh sách tickets cần ticketCode + lastMessagePreview.
     * Sinh mã ngắn từ publicId để hiển thị.
     */
    public record TicketSummary(SupportTicket ticket, SupportMessage lastMessage) {
        public String getTicketCode() {
            String pid = ticket.getPublicId();
            return pid != null && pid.length() >= 8 ? "TCK-" + pid.substring(0, 8).toUpperCase() : "TCK-" + pid;
        }
        public String getLastMessagePreview() {
            if (lastMessage == null || lastMessage.getBody() == null) return null;
            String b = lastMessage.getBody();
            return b.length() > 80 ? b.substring(0, 80) + "..." : b;
        }
    }

    public record TicketView(SupportTicket ticket, List<SupportMessage> messages) {}
}
