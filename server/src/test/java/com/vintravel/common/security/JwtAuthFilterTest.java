package com.vintravel.common.security;

import com.vintravel.modules.users.User;
import com.vintravel.modules.users.UserRepository;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JwtAuthFilterTest {
    private final JwtService tokens = mock(JwtService.class);
    private final UserRepository users = mock(UserRepository.class);
    private final JwtAuthFilter filter = new JwtAuthFilter(tokens, users);

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void ignoresAccessTokenAfterPrivilegeIsRemoved() throws Exception {
        var account = new User();
        account.setPublicId("account-public-id");
        account.setStatus(User.Status.active);
        account.setRole(User.Role.user);
        runFilter(account, "admin");
        assertThat(CurrentUser.id()).isNull();
    }

    @Test
    void onlyGrantsNewRoleToAnAccessTokenIssuedForThatRole() throws Exception {
        var account = new User();
        account.setPublicId("account-public-id");
        account.setStatus(User.Status.active);
        account.setRole(User.Role.admin);
        runFilter(account, "user");
        assertThat(CurrentUser.id()).isNull();
        runFilter(account, "admin");
        assertThat(CurrentUser.role()).isEqualTo("admin");
    }

    @Test
    void ignoresAccessTokenForDisabledAccount() throws Exception {
        var account = new User();
        account.setPublicId("account-public-id");
        account.setRole(User.Role.admin);
        account.setStatus(User.Status.pending);
        runFilter(account, "admin");
        assertThat(CurrentUser.id()).isNull();
    }

    private void runFilter(User account, String tokenRole) throws Exception {
        var claims = mock(Claims.class);
        when(claims.getSubject()).thenReturn("5");
        when(claims.get("type", String.class)).thenReturn("access");
        when(claims.get("pid", String.class)).thenReturn("account-public-id");
        when(claims.get("role", String.class)).thenReturn(tokenRole);
        when(tokens.parseAccess("fixture-access")).thenReturn(claims);
        when(users.findById(5L)).thenReturn(Optional.of(account));
        var request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer fixture-access");
        filter.doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
    }
}
