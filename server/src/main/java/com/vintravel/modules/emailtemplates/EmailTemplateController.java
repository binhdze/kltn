package com.vintravel.modules.emailtemplates;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class EmailTemplateController {

    private final EmailTemplateService service;

    @GetMapping("/admin/email-templates")
    public List<EmailTemplateEntity> list() {
        return service.list();
    }

    @GetMapping("/admin/email-templates/{code}")
    public EmailTemplateEntity get(@PathVariable String code) {
        return service.getByCode(code);
    }

    @PostMapping("/admin/email-templates")
    public EmailTemplateEntity upsert(@RequestBody EmailTemplateEntity body) {
        return service.upsert(body);
    }

    @DeleteMapping("/admin/email-templates/{code}")
    public Map<String, Boolean> delete(@PathVariable String code) {
        service.delete(code);
        return Map.of("success", true);
    }
}
