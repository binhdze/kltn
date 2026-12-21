package com.vintravel.modules.users;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class UserAdminController {

    private final UserAdminService service;

    @GetMapping("/admin/users")
    public List<User> list(
            @RequestParam(required = false) User.Role role,
            @RequestParam(required = false) User.Status status,
            @RequestParam(required = false) String search) {
        return service.list(role, status, search);
    }

    @GetMapping("/admin/users/{publicId}")
    public User get(@PathVariable String publicId) {
        return service.getByPublicId(publicId);
    }

    @PostMapping("/admin/users")
    public User create(@RequestBody UserAdminService.CreateUserRequest body,
                       HttpServletRequest http) {
        return service.adminCreate(body, http);
    }

    @PutMapping("/admin/users/{publicId}")
    public User update(@PathVariable String publicId,
                       @RequestBody User body,
                       HttpServletRequest http) {
        User u = service.getByPublicId(publicId);
        return service.adminUpdate(u.getId(), body, http);
    }

    @PostMapping("/admin/users/{publicId}/status")
    public User setStatus(@PathVariable String publicId,
                          @RequestBody Map<String, String> body,
                          HttpServletRequest http) {
        User u = service.getByPublicId(publicId);
        User.Status st = User.Status.valueOf(body.getOrDefault("status", "active"));
        return service.setStatus(u.getId(), st, http);
    }

    @DeleteMapping("/admin/users/{publicId}")
    public Map<String, Boolean> delete(@PathVariable String publicId,
                                       HttpServletRequest http) {
        User u = service.getByPublicId(publicId);
        service.adminDelete(u.getId(), http);
        return Map.of("success", true);
    }
}
