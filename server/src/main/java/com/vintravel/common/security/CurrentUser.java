package com.vintravel.common.security;

import org.springframework.security.core.context.SecurityContextHolder;

public final class CurrentUser {
    private CurrentUser() {}

    public static AuthPrincipal get() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AuthPrincipal p)) {
            return null;
        }
        return p;
    }

    public static Long id() {
        var p = get();
        return p == null ? null : p.userId();
    }

    public static String role() {
        var p = get();
        return p == null ? null : p.role();
    }

    public static boolean isAdmin() {
        return "admin".equalsIgnoreCase(role());
    }

    public static boolean isPartner() {
        return "partner".equalsIgnoreCase(role());
    }
}