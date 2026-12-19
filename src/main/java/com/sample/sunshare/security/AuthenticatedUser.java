package com.sample.sunshare.security;

/**
 * Immutable representation of the server-verified caller extracted from
 * the signed Bearer token and validated against MySQL users table.
 */
public record AuthenticatedUser(long userId, String role) {

    public boolean isCoordinator() {
        return "COORDINATOR".equalsIgnoreCase(role);
    }

    public boolean isProsumer() {
        return "PROSUMER".equalsIgnoreCase(role);
    }

    public boolean isMember() {
        return "MEMBER".equalsIgnoreCase(role);
    }
}
