package com.vintravel.common.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository users;

    public JwtAuthFilter(JwtService jwtService, UserRepository users) {
        this.jwtService = jwtService;
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req,
                                    HttpServletResponse res,
                                    FilterChain chain) throws ServletException, IOException {
        String header = req.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            chain.doFilter(req, res);
            return;
        }

        String token = header.substring(7);
        try {
            Claims c = jwtService.parseAccess(token);
            if (!"access".equals(c.get("type", String.class))) {
                chain.doFilter(req, res);
                return;
            }
            Long userId = Long.parseLong(c.getSubject());
            users.findById(userId)
                .filter(user -> user.getStatus() == User.Status.active && user.getRole() != null
                    && user.getRole().name().equals(c.get("role", String.class))
                    && Objects.equals(user.getPublicId(), c.get("pid", String.class)))
                .ifPresent(user -> {
                    String role = user.getRole().name();
                    AuthPrincipal principal = new AuthPrincipal(userId, user.getPublicId(), role);
                    var auth = new UsernamePasswordAuthenticationToken(principal, null,
                        List.of(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase(Locale.ROOT))));
                    auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(req));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                });
        } catch (JwtException | NumberFormatException ignored) {
            // invalid -> chỉ tiếp tục với context rỗng, controller sẽ trả 401 nếu cần
        }
        chain.doFilter(req, res);
    }
}
