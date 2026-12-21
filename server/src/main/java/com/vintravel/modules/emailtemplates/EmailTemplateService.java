package com.vintravel.modules.emailtemplates;

import com.vintravel.common.api.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class EmailTemplateService {

    private final EmailTemplateRepository repo;

    public List<EmailTemplateEntity> list() {
        return repo.findAll();
    }

    public EmailTemplateEntity getByCode(String code) {
        return repo.findByCode(code)
            .orElseThrow(() -> ApiException.notFound("TEMPLATE_NOT_FOUND", "Không tìm thấy mẫu"));
    }

    @Transactional
    public EmailTemplateEntity upsert(EmailTemplateEntity body) {
        if (body.getCode() == null || body.getCode().isBlank()) {
            throw ApiException.badRequest("INVALID_CODE", "Thiếu code");
        }
        EmailTemplateEntity t = repo.findByCode(body.getCode()).orElseGet(EmailTemplateEntity::new);
        t.setCode(body.getCode());
        if (body.getName() != null) t.setName(body.getName());
        if (body.getSubject() != null) t.setSubject(body.getSubject());
        if (body.getBody() != null) t.setBody(body.getBody());
        if (body.getVariablesJson() != null) t.setVariablesJson(body.getVariablesJson());
        return repo.save(t);
    }

    @Transactional
    public void delete(String code) {
        EmailTemplateEntity t = getByCode(code);
        repo.delete(t);
    }
}
