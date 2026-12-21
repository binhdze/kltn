package com.vintravel.modules.leads;

import com.vintravel.common.api.ApiException;
import com.vintravel.common.security.CurrentUser;
import com.vintravel.modules.partners.Partner;
import com.vintravel.modules.partners.PartnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LeadService {

    private final LeadRepository repo;
    private final PartnerRepository partnerRepo;

    public List<LeadEntity> partnerList() {
        return repo.findAllByPartnerIdOrderByCreatedAtDesc(currentPartnerId());
    }

    @Transactional
    public LeadEntity partnerCreate(LeadEntity body) {
        body.setPartnerId(currentPartnerId());
        if (body.getPublicId() == null) body.setPublicId(UUID.randomUUID().toString());
        if (body.getStatus() == null) body.setStatus(LeadEntity.Status.NEW);
        if (body.getInteractions() == null) body.setInteractions(0);
        return repo.save(body);
    }

    @Transactional
    public LeadEntity partnerUpdate(String publicId, LeadEntity body) {
        LeadEntity lead = partnerOwnLead(publicId);
        if (body.getName() != null) lead.setName(body.getName());
        if (body.getEmail() != null) lead.setEmail(body.getEmail());
        if (body.getPhone() != null) lead.setPhone(body.getPhone());
        if (body.getSource() != null) lead.setSource(body.getSource());
        if (body.getService() != null) lead.setService(body.getService());
        if (body.getStatus() != null) lead.setStatus(body.getStatus());
        if (body.getNotes() != null) lead.setNotes(body.getNotes());
        return repo.save(lead);
    }

    @Transactional
    public LeadEntity partnerAddNote(String publicId, String note) {
        LeadEntity lead = partnerOwnLead(publicId);
        String existing = lead.getNotes();
        String combined = (existing == null || existing.isBlank())
            ? note : existing + "\n---\n" + note;
        lead.setNotes(combined);
        lead.setInteractions((lead.getInteractions() == null ? 0 : lead.getInteractions()) + 1);
        lead.setLastContactAt(LocalDateTime.now());
        return repo.save(lead);
    }

    @Transactional
    public void partnerDelete(String publicId) {
        LeadEntity lead = partnerOwnLead(publicId);
        repo.delete(lead);
    }

    // ==================== Admin ====================

    public List<LeadEntity> adminList() {
        return repo.findAll();
    }

    // ==================== helpers ====================

    private Long currentPartnerId() {
        Long uid = CurrentUser.id();
        return partnerRepo.findByUserId(uid)
            .orElseThrow(() -> ApiException.forbidden("NOT_PARTNER", "Tài khoản chưa đăng ký đối tác"))
            .getId();
    }

    private LeadEntity partnerOwnLead(String publicId) {
        Long pid = currentPartnerId();
        LeadEntity l = repo.findByPublicId(publicId)
            .orElseThrow(() -> ApiException.notFound("LEAD_NOT_FOUND", "Không tìm thấy lead"));
        if (!l.getPartnerId().equals(pid)) {
            throw ApiException.forbidden("FORBIDDEN", "Không có quyền");
        }
        return l;
    }
}
