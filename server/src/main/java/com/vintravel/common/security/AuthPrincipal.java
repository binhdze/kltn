package com.vintravel.common.security;

import java.security.Principal;

public record AuthPrincipal(Long userId, String publicId, String role) implements Principal {
    @Override
    public String getName() {
        return publicId;
    }
}