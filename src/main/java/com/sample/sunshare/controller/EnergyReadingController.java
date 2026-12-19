
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.EnergyReading;
import com.sample.sunshare.model.Installation;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.security.AuthenticatedUser;
import com.sample.sunshare.security.ForbiddenException;
import com.sample.sunshare.service.EnergyReadingService;
import com.sample.sunshare.service.InstallationService;

@RestController
@RequestMapping("/api/readings")
public class EnergyReadingController {

    @Autowired
    private EnergyReadingService energyReadingService;

    @Autowired
    private InstallationService installationService;

    // Get all readings
    @GetMapping
    public List<EnergyReading> getAllReadings() {
        return energyReadingService.getAllReadings();
    }

    // Get reading by ID
    @GetMapping("/{id}")
    public ResponseEntity<EnergyReading> getReadingById(
            @PathVariable long id) {

        EnergyReading reading =
                energyReadingService.getReadingById(id);

        if (reading == null) {
            return ResponseEntity.notFound().build();
        }

        AuthContextHolder.requireSelfOrCoordinator(reading.getUserId());
        return ResponseEntity.ok(reading);
    }

    // Get readings by user
    @GetMapping("/user/{userId}")
    public List<EnergyReading> getReadingsByUser(
            @PathVariable long userId) {

        AuthContextHolder.requireSelfOrCoordinator(userId);
        return energyReadingService.getReadingsByUser(userId);
    }

    // Get pending readings
    @GetMapping("/pending")
    public List<EnergyReading> getPendingReadings() {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        return energyReadingService.getPendingReadings();
    }

    // Read-only data quality & missing-period completeness summary
    @GetMapping("/quality")
    public ResponseEntity<?> getDataQuality(
            @RequestParam(required = false) Long communityId) {
        AuthenticatedUser caller = AuthContextHolder.requireUser();
        return ResponseEntity.ok(
                energyReadingService.getDataQualitySummary(
                        caller.userId(), caller.isCoordinator(), communityId));
    }

    // Approve reading
    @PutMapping("/{id}/approve")
    public ResponseEntity<String> approveReading(
            @PathVariable long id) {

        AuthContextHolder.requireAnyRole("COORDINATOR");
        int result = energyReadingService.approveReading(id);

        if (result > 0) {
            return ResponseEntity.ok("Reading approved successfully");
        }

        return ResponseEntity.badRequest()
                .body("Reading not found or already processed");
    }

    // Reject reading
    @PutMapping("/{id}/reject")
    public ResponseEntity<String> rejectReading(
            @PathVariable long id) {

        AuthContextHolder.requireAnyRole("COORDINATOR");
        int result = energyReadingService.rejectReading(id);

        if (result > 0) {
            return ResponseEntity.ok("Reading rejected successfully");
        }

        return ResponseEntity.badRequest()
                .body("Reading not found or already processed");
    }

    // Submit reading
    @PostMapping
    public ResponseEntity<String> addReading(
            @RequestBody EnergyReading reading) {

        AuthenticatedUser caller = AuthContextHolder.requireUser();
        if (!caller.isCoordinator()) {
            reading.setUserId(caller.userId());
        }
        if ("INSTALLATION".equalsIgnoreCase(reading.getReadingSource())
                && reading.getInstallationId() != null) {
            Installation inst = installationService.getInstallationById(reading.getInstallationId());
            if (inst == null) {
                return ResponseEntity.notFound().build();
            }
            if (inst.getUserId() != reading.getUserId() && !caller.isCoordinator()) {
                throw new ForbiddenException("You do not own the referenced installation.");
            }
        }

        try {
            int result = energyReadingService.addReading(reading);

            if (result > 0) {
                return ResponseEntity.ok(
                        "Energy reading submitted successfully");
            }

            return ResponseEntity.badRequest().build();

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

