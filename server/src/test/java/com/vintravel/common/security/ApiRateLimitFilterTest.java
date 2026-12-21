package com.vintravel.common.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.*;

class ApiRateLimitFilterTest {

    @Test
    void limitsSensitivePostsPerClientAddress() throws Exception {
        ApiRateLimitFilter filter = new ApiRateLimitFilter(true, 2, 2, 2, 2, 2);

        assertEquals(200, execute(filter, "POST", "/auth/login", "10.0.0.1").getStatus());
        assertEquals(200, execute(filter, "POST", "/auth/login", "10.0.0.1").getStatus());

        MockHttpServletResponse blocked = execute(filter, "POST", "/auth/login", "10.0.0.1");
        assertEquals(429, blocked.getStatus());
        assertNotNull(blocked.getHeader("Retry-After"));
        assertTrue(blocked.getContentAsString().contains("RATE_LIMITED"));

        assertEquals(200, execute(filter, "POST", "/auth/login", "10.0.0.2").getStatus());
    }

    @Test
    void ignoresPublicReadsAndPreflightRequests() throws Exception {
        ApiRateLimitFilter filter = new ApiRateLimitFilter(true, 1, 1, 1, 1, 1);
        for (int i = 0; i < 4; i++) {
            assertEquals(200, execute(filter, "GET", "/services", "10.0.0.1").getStatus());
            assertEquals(200, execute(filter, "OPTIONS", "/auth/login", "10.0.0.1").getStatus());
        }
    }

    @Test
    void limitsAiRequestsToControlProviderCost() throws Exception {
        ApiRateLimitFilter filter = new ApiRateLimitFilter(true, 20, 10, 60, 120, 2);
        assertEquals(200, execute(filter, "POST", "/ai/chat", "10.0.0.3").getStatus());
        assertEquals(200, execute(filter, "POST", "/ai/chat", "10.0.0.3").getStatus());
        assertEquals(429, execute(filter, "POST", "/ai/chat", "10.0.0.3").getStatus());
    }

    private MockHttpServletResponse execute(ApiRateLimitFilter filter, String method,
                                            String path, String remoteAddress) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        request.setServletPath(path);
        request.setRemoteAddr(remoteAddress);
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilterInternal(request, response, new MockFilterChain());
        return response;
    }
}
