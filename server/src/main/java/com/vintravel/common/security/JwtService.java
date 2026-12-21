package com.vintravel.common.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtService {

    private final SecretKey accessKey;
    private final SecretKey refreshKey;
    private final long accessTtl;
    private final long refreshTtl;

    public JwtService(@Value("${jwt.access-secret}") String accessSecret,
                      @Value("${jwt.refresh-secret}") String refreshSecret,
                      @Value("${jwt.access-expires}") long accessTtl,
                      @Value("${jwt.refresh-expires}") long refreshTtl) {
        this.accessKey  = buildKey(accessSecret);
        this.refreshKey = buildKey(refreshSecret);
        this.accessTtl  = accessTtl * 1000L;
        this.refreshTtl = refreshTtl * 1000L;
    }

    private SecretKey buildKey(String secret) {
        try {
            byte[] bytes = Decoders.BASE64.decode(secret);
            return Keys.hmacShaKeyFor(bytes);
        } catch (Exception ex) {
            return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        }
    }

    public String generateAccessToken(Long userId, String publicId, String role) {
        Date now = new Date();
        return Jwts.builder()
            .id(UUID.randomUUID().toString())
            .subject(String.valueOf(userId))
            .claim("pid", publicId)
            .claim("role", role)
            .claim("type", "access")
            .issuedAt(now)
            .expiration(new Date(now.getTime() + accessTtl))
            .signWith(accessKey)
            .compact();
    }

    public String generateRefreshToken(Long userId, String publicId) {
        Date now = new Date();
        return Jwts.builder()
            .id(UUID.randomUUID().toString())
            .subject(String.valueOf(userId))
            .claim("pid", publicId)
            .claim("type", "refresh")
            .issuedAt(now)
            .expiration(new Date(now.getTime() + refreshTtl))
            .signWith(refreshKey)
            .compact();
    }

    public Claims parseAccess(String token) {
        return Jwts.parser().verifyWith(accessKey).build().parseSignedClaims(token).getPayload();
    }

    public Claims parseRefresh(String token) {
        return Jwts.parser().verifyWith(refreshKey).build().parseSignedClaims(token).getPayload();
    }

    public long getAccessTtl()  { return accessTtl; }
    public long getRefreshTtl() { return refreshTtl; }

    public static String hash(String s) {
        java.security.MessageDigest md;
        try { md = java.security.MessageDigest.getInstance("SHA-256"); }
        catch (Exception e) { throw new IllegalStateException(e); }
        byte[] hash = md.digest(s.getBytes(StandardCharsets.UTF_8));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
    }
}