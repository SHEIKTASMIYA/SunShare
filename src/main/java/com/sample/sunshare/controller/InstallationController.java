
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.Installation;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.security.AuthenticatedUser;
import com.sample.sunshare.security.ForbiddenException;
import com.sample.sunshare.service.InstallationService;

@RestController
@RequestMapping("/api/installations")
public class InstallationController {

    @Autowired
    private InstallationService installationService;

    // Get all installations
    @GetMapping
    public List<Installation> getAllInstallations() {
        return installationService.getAllInstallations();
    }

    // Get installation by ID
    @GetMapping("/{id}")
    public ResponseEntity<Installation> getInstallationById(
            @PathVariable long id) {

        Installation installation =
                installationService.getInstallationById(id);

        if (installation == null) {
            return ResponseEntity.notFound().build();
        }

        AuthContextHolder.requireSelfOrCoordinator(installation.getUserId());
        return ResponseEntity.ok(installation);
    }

    // Add installation
    @PostMapping
    public ResponseEntity<String> addInstallation(
            @RequestBody Installation installation) {

        AuthenticatedUser caller = AuthContextHolder.requireAnyRole("PROSUMER", "COORDINATOR");
        if (!caller.isCoordinator()) {
            installation.setUserId(caller.userId());
        }

        try {
            int result =
                    installationService.addInstallation(installation);

            if (result > 0) {
                return ResponseEntity.ok(
                        "Installation registered successfully");
            }

            return ResponseEntity.badRequest().build();

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Update installation
    @PutMapping("/{id}")
    public ResponseEntity<String> updateInstallation(
            @PathVariable long id,
            @RequestBody Installation installation) {

        AuthenticatedUser caller = AuthContextHolder.requireAnyRole("PROSUMER", "COORDINATOR");
        Installation existing = installationService.getInstallationById(id);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        if (existing.getUserId() != caller.userId() && !caller.isCoordinator()) {
            throw new ForbiddenException("You do not own this installation.");
        }

        installation.setInstallationId(id);
        if (!caller.isCoordinator()) {
            installation.setUserId(existing.getUserId());
        }

        try {
            int result =
                    installationService.updateInstallation(installation);

            if (result > 0) {
                return ResponseEntity.ok(
                        "Installation updated successfully");
            }

            return ResponseEntity.notFound().build();

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
 // Get installations by user ID
    @GetMapping("/user/{userId}")
    public List<Installation> getInstallationsByUser(
            @PathVariable long userId) {

        AuthContextHolder.requireSelfOrCoordinator(userId);
        return installationService.getInstallationsByUser(userId);
    }

    // Get installations by community ID
    @GetMapping("/community/{communityId}")
    public List<Installation> getInstallationsByCommunity(
            @PathVariable long communityId) {

        return installationService.getInstallationsByCommunity(communityId);
    }// Delete installation
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteInstallation(
            @PathVariable long id) {

        AuthenticatedUser caller = AuthContextHolder.requireAnyRole("PROSUMER", "COORDINATOR");
        Installation existing = installationService.getInstallationById(id);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        if (existing.getUserId() != caller.userId() && !caller.isCoordinator()) {
            throw new ForbiddenException("You do not own this installation.");
        }

        try {
            int result = installationService.deleteInstallation(id);

            if (result > 0) {
                return ResponseEntity.ok(
                        "Installation deleted successfully");
            }

            return ResponseEntity.notFound().build();

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

