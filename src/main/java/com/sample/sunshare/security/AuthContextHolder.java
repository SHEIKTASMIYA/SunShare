package com.sample.sunshare.security;

import java.util.Arrays;

/**
 * Holds the authenticated user for the current request thread.
 * Populated by AuthInterceptor and cleared in afterCompletion().
 */
public final class AuthContextHolder {

    private static final ThreadLocal<AuthenticatedUser> CONTEXT = new ThreadLocal<>();

    private AuthContextHolder() {
    }

    public static void set(AuthenticatedUser user) {
        CONTEXT.set(user);
    }

    public static AuthenticatedUser get() {
        return CONTEXT.get();
    }

    public static void clear() {
        CONTEXT.remove();
    }

    public static AuthenticatedUser requireUser() {
        AuthenticatedUser user = CONTEXT.get();
        if (user == null) {
            throw new UnauthorizedException("Authentication required.");
        }
        return user;
    }

    public static AuthenticatedUser requireAnyRole(String... allowedRoles) {
        AuthenticatedUser user = requireUser();
        boolean match = Arrays.stream(allowedRoles)
                .anyMatch(r -> r.equalsIgnoreCase(user.role()));
        if (!match) {
            throw new ForbiddenException("You do not have permission to perform this action.");
        }
        return user;
    }

    public static void requireSelfOrCoordinator(long targetUserId) {
        AuthenticatedUser user = requireUser();
        if (user.userId() != targetUserId && !user.isCoordinator()) {
            throw new ForbiddenException("You are not authorized to access or modify another user's resource.");
        }
    }
}
