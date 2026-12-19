package com.sample.sunshare.service;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import com.sample.sunshare.dao.UserDAO;
import com.sample.sunshare.dto.UserAdminDTO;
import com.sample.sunshare.dto.UserDirectoryDTO;
import com.sample.sunshare.dto.UserProfileDTO;
import com.sample.sunshare.model.User;

@Service
public class UserService {

    @Autowired
    private UserDAO userDAO;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    private static final List<String> VALID_ROLES =
            Arrays.asList("PROSUMER", "MEMBER", "COORDINATOR");

    public List<User> getAllUsers() {
        return userDAO.getAllUsers();
    }

    public List<UserAdminDTO> getAllAdminUsers() {
        return userDAO.getAllUsers().stream()
                .map(UserAdminDTO::fromUser)
                .toList();
    }

    public List<UserDirectoryDTO> getUserDirectory() {
        return userDAO.getAllUsers().stream()
                .filter(u -> !"INACTIVE".equalsIgnoreCase(u.getAccountStatus()))
                .map(u -> new UserDirectoryDTO(u.getUserId(), u.getFullName()))
                .toList();
    }

    public User getUserById(long id) {
        return userDAO.getUserById(id);
    }

    public UserProfileDTO getProfileById(long id) {
        User user = userDAO.getUserById(id);
        return user != null ? UserProfileDTO.fromUser(user) : null;
    }

    public int addUser(User user) {
        user.setPasswordHash(encoder.encode(user.getPasswordHash()));
        return userDAO.addUser(user);
    }

    public User registerAndReturn(User user, String rawPassword) {
        if (user == null || user.getFullName() == null || user.getFullName().isBlank()) {
            throw new IllegalArgumentException("Full name is required");
        }
        if (user.getEmail() == null || user.getEmail().isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }
        if (rawPassword == null || rawPassword.length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters");
        }
        String role = user.getRole() != null ? user.getRole().trim().toUpperCase() : "";
        if (!VALID_ROLES.contains(role)) {
            throw new IllegalArgumentException("Role must be PROSUMER, MEMBER, or COORDINATOR");
        }

        user.setFullName(user.getFullName().trim());
        user.setEmail(user.getEmail().trim().toLowerCase());
        user.setRole(role);
        user.setPasswordHash(encoder.encode(rawPassword));

        long newId = userDAO.addUserReturningId(user);
        if (newId <= 0) {
            throw new RuntimeException("Failed to create user account");
        }
        return userDAO.getUserById(newId);
    }

    public User authenticate(String email, String rawPassword) {
        if (email == null || email.isBlank() || rawPassword == null || rawPassword.isBlank()) {
            throw new IllegalArgumentException("Email and password are required");
        }

        User found = userDAO.findByEmailWithPassword(email.trim());
        if (found == null || !encoder.matches(rawPassword, found.getPasswordHash())) {
            return null;
        }

        found.setPasswordHash(null);
        return found;
    }

    public int updateUser(User user) {
        return userDAO.updateUser(user);
    }

    public int updateAccountStatus(long id, String status) {
        if (status == null) {
            throw new IllegalArgumentException("Account status is required");
        }
        String normalized = status.trim().toUpperCase();
        if (!"ACTIVE".equals(normalized) && !"INACTIVE".equals(normalized)) {
            throw new IllegalArgumentException("Account status must be ACTIVE or INACTIVE");
        }
        return userDAO.updateAccountStatus(id, normalized);
    }

    public int changePassword(long id, String currentPassword, String newPassword) {
        if (currentPassword == null || newPassword == null || newPassword.length() < 6) {
            throw new IllegalArgumentException("New password must be at least 6 characters");
        }
        User existing = userDAO.findByIdWithPassword(id);
        if (existing == null) {
            throw new IllegalArgumentException("User not found");
        }
        if (!encoder.matches(currentPassword, existing.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }
        return userDAO.updatePasswordHash(id, encoder.encode(newPassword));
    }

    public int deleteUser(long id) {
        return userDAO.deleteUser(id);
    }

    public boolean emailExists(String email) {
        return userDAO.emailExists(email);
    }
}
