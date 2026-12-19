package com.sample.sunshare.dto;

import com.sample.sunshare.model.User;

/**
 * Profile DTO returned for self-profile or COORDINATOR inspection.
 * Explicitly excludes passwordHash and authToken.
 */
public record UserProfileDTO(
        long userId,
        String fullName,
        String email,
        String phoneNumber,
        String role,
        String accountStatus
) {
    public static UserProfileDTO fromUser(User user) {
        return new UserProfileDTO(
                user.getUserId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhoneNumber(),
                user.getRole(),
                user.getAccountStatus()
        );
    }
}
