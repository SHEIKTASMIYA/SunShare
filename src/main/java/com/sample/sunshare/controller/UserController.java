package com.sample.sunshare.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.User;
import com.sample.sunshare.service.UserService;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserService userService;

    // Get all users
    @GetMapping
    public List<User> getAllUsers() {
        return userService.getAllUsers();
    }

    // Get user by ID
    @GetMapping("/{id}")
    public ResponseEntity<User> getUserById(@PathVariable long id) {
        User user = userService.getUserById(id);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(user);
    }

    // Register user
    @PostMapping
    public ResponseEntity<String> addUser(@RequestBody User user) {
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
        user.setUserId(id);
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
        int result = userService.deleteUser(id);
        if (result > 0) {
            return ResponseEntity.ok("User deleted successfully");
        }
        return ResponseEntity.notFound().build();
    }
}
