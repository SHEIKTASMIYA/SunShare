package com.sample.sunshare.service;

import com.sample.sunshare.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;

/**
 * Issues and verifies server-signed HMAC-SHA256 session tokens so Spring Boot
 * never trusts an unverified client-supplied X-User-Id header.
 */
@Service
public class AuthTokenService {

    private static final long DEFAULT_TTL_SECONDS = 86400L; // 24 hours
    private final byte[] secretBytes;

    public AuthTokenService(@Value("${sunshare.auth.token-secret:}") String configuredSecret) {
        if (configuredSecret != null && !configuredSecret.isBlank()) {
            this.secretBytes = configuredSecret.getBytes(StandardCharsets.UTF_8);
        } else {
            byte[] random = new byte[32];
            new SecureRandom().nextBytes(random);
            this.secretBytes = random;
        }
    }

    public String issueToken(User user) {
        return issueTokenAt(user, Instant.now().getEpochSecond());
    }

    public String issueTokenAt(User user, long issuedAtEpochSec) {
        if (user == null || user.getUserId() <= 0) {
            throw new IllegalArgumentException("Valid user required to issue auth token.");
        }
        String payload = user.getUserId() + ":" + (user.getRole() != null ? user.getRole() : "") + ":" + issuedAtEpochSec;
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String signature = sign(encodedPayload);
        return encodedPayload + "." + signature;
    }

    public long verifyAndExtractUserId(String authorizationHeader) {
        if (authorizationHeader == null || !authorizationHeader.startsWith("Bearer ")) {
            throw new SecurityException("Missing or invalid Authorization Bearer token.");
        }
        String token = authorizationHeader.substring(7).trim();
        int dotIdx = token.indexOf('.');
        if (dotIdx <= 0 || dotIdx >= token.length() - 1) {
            throw new SecurityException("Malformed authentication token.");
        }
        String encodedPayload = token.substring(0, dotIdx);
        String providedSig = token.substring(dotIdx + 1);
        String expectedSig = sign(encodedPayload);

        if (!MessageDigest.isEqual(
                providedSig.getBytes(StandardCharsets.UTF_8),
                expectedSig.getBytes(StandardCharsets.UTF_8))) {
            throw new SecurityException("Invalid authentication token signature.");
        }

        String payload = new String(Base64.getUrlDecoder().decode(encodedPayload), StandardCharsets.UTF_8);
        String[] parts = payload.split(":");
        if (parts.length < 3) {
            throw new SecurityException("Invalid authentication token payload.");
        }

        long userId;
        long issuedAt;
        try {
            userId = Long.parseLong(parts[0]);
            issuedAt = Long.parseLong(parts[2]);
        } catch (NumberFormatException ex) {
            throw new SecurityException("Invalid authentication token claims.");
        }

        long age = Instant.now().getEpochSecond() - issuedAt;
        if (age < -60 || age > DEFAULT_TTL_SECONDS) {
            throw new SecurityException("Authentication token has expired.");
        }
        return userId;
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to compute HMAC signature.", ex);
        }
    }
}
