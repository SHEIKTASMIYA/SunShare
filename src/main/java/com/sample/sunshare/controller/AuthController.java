package com.sample.sunshare.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.User;
import com.sample.sunshare.service.AuthTokenService;
import com.sample.sunshare.service.UserService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserService userService;

    @Autowired
    private AuthTokenService authTokenService;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        try {
            String email = credentials.get("email");
            String password = credentials.get("password");

            User user = userService.authenticate(email, password);
            if (user == null) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body("Invalid email or password");
            }

            if ("INACTIVE".equalsIgnoreCase(user.getAccountStatus())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body("Account is INACTIVE. Contact your Cooperative Coordinator.");
            }

            user.setAuthToken(authTokenService.issueToken(user));
            return ResponseEntity.ok(user);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> payload) {
        try {
            String email = payload.get("email");
            if (email != null && userService.emailExists(email.trim())) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body("An account with this email already exists");
            }

            User user = new User();
            user.setFullName(payload.get("fullName"));
            user.setEmail(email);
            user.setPhoneNumber(payload.get("phoneNumber"));
            user.setRole(payload.get("role"));

            String rawPassword = payload.get("password") != null
                    ? payload.get("password")
                    : payload.get("passwordHash");

            User created = userService.registerAndReturn(user, rawPassword);
            created.setAuthToken(authTokenService.issueToken(created));
            return ResponseEntity.ok(created);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
