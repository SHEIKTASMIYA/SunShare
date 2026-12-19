package com.sample.sunshare.service;

import com.sample.sunshare.model.User;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class AuthTokenServiceTest {

    @Test
    void issuesAndVerifiesSignedToken() {
        AuthTokenService service = new AuthTokenService("test-secret-key-for-hmac-256");
        User user = new User();
        user.setUserId(42L);
        user.setRole("PROSUMER");

        String token = service.issueToken(user);
        assertNotNull(token);
        assertTrue(token.contains("."));

        long extractedId = service.verifyAndExtractUserId("Bearer " + token);
        assertEquals(42L, extractedId);
    }

    @Test
    void rejectsTamperedOrMissingToken() {
        AuthTokenService service = new AuthTokenService("test-secret-key-for-hmac-256");
        User user = new User();
        user.setUserId(1L);
        user.setRole("PROSUMER");

        String token = service.issueToken(user);
        String tampered = token.substring(0, token.length() - 2) + "xx";

        assertThrows(SecurityException.class, () -> service.verifyAndExtractUserId(null));
        assertThrows(SecurityException.class, () -> service.verifyAndExtractUserId("Basic abc"));
        assertThrows(SecurityException.class, () -> service.verifyAndExtractUserId("Bearer " + tampered));
    }
}
