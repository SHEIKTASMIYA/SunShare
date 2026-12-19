package com.sample.sunshare.dto;

import com.sample.sunshare.model.User;

/**
 * Administrative user DTO for COORDINATOR user management.
 * Explicitly excludes passwordHash and authToken.
 */
public record UserAdminDTO(
        long userId,
        String fullName,
        String email,
        String phoneNumber,
        String role,
        String accountStatus
) {
    public static UserAdminDTO fromUser(User user) {
        return new UserAdminDTO(
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhoneNumber(),
                user.getRole(),
                user.getAccountStatus()
        );
    }
}
