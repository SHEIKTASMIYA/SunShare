package com.sample.sunshare.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.dto.UserAdminDTO;
import com.sample.sunshare.dto.UserDirectoryDTO;
import com.sample.sunshare.dto.UserProfileDTO;
import com.sample.sunshare.model.User;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.security.AuthenticatedUser;
import com.sample.sunshare.service.UserService;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserService userService;

    // Get all users (COORDINATOR only — administrative view without credentials)
    @GetMapping
    public List<UserAdminDTO> getAllUsers() {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        return userService.getAllAdminUsers();
    }

    // Minimal community directory (authenticated users — userId and displayName only)
    @GetMapping("/directory")
    public List<UserDirectoryDTO> getUserDirectory() {
        AuthContextHolder.requireUser();
        return userService.getUserDirectory();
    }

    // Get user profile by ID (self or COORDINATOR only)
    @GetMapping("/{id}")
    public ResponseEntity<UserProfileDTO> getUserById(@PathVariable long id) {
        AuthContextHolder.requireSelfOrCoordinator(id);
        UserProfileDTO profile = userService.getProfileById(id);
        if (profile == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(profile);
    }

    // Register user
    @PostMapping
    public ResponseEntity<String> addUser(@RequestBody User user) {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        if (userService.emailExists(user.getEmail())) {
            return ResponseEntity.status(409).body("Email already registered");
        }
        int result = userService.addUser(user);
        if (result > 0) {
            return ResponseEntity.ok("User registered successfully");
        }
        return ResponseEntity.badRequest().build();
    }

    // Update user
    @PutMapping("/{id}")
    public ResponseEntity<String> updateUser(
            @PathVariable long id,
            @RequestBody User user) {
        AuthenticatedUser caller = AuthContextHolder.requireUser();
        AuthContextHolder.requireSelfOrCoordinator(id);
        user.setUserId(id);
        if (!caller.isCoordinator()) {
            user.setRole(caller.role());
        }
        int result = userService.updateUser(user);
        if (result > 0) {
            return ResponseEntity.ok("User updated successfully");
        }
        return ResponseEntity.notFound().build();
    }

    // Update account status (ACTIVE / INACTIVE)
    @PutMapping("/{id}/status")
    public ResponseEntity<String> updateAccountStatus(
            @PathVariable long id,
            @RequestParam String status) {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        try {
            int result = userService.updateAccountStatus(id, status);
            if (result > 0) {
                return ResponseEntity.ok("User account status updated successfully");
            }
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Update user password
    @PutMapping("/{id}/password")
    public ResponseEntity<String> changePassword(
            @PathVariable long id,
            @RequestBody Map<String, String> payload) {
        AuthContextHolder.requireSelfOrCoordinator(id);
        try {
            int result = userService.changePassword(
                    id,
                    payload.get("currentPassword"),
                    payload.get("newPassword"));
            if (result > 0) {
                return ResponseEntity.ok("Password updated successfully");
            }
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Delete user
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteUser(@PathVariable long id) {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        int result = userService.deleteUser(id);
        if (result > 0) {
            return ResponseEntity.ok("User deleted successfully");
        }
        return ResponseEntity.notFound().build();
    }
}
