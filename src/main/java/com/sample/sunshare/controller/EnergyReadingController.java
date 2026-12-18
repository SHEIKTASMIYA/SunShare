
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.EnergyReading;
import com.sample.sunshare.service.EnergyReadingService;

@RestController
@RequestMapping("/api/readings")
public class EnergyReadingController {

    @Autowired
    private EnergyReadingService energyReadingService;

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

        return ResponseEntity.ok(reading);
    }

    // Get readings by user
    @GetMapping("/user/{userId}")
    public List<EnergyReading> getReadingsByUser(
            @PathVariable long userId) {

        return energyReadingService.getReadingsByUser(userId);
    }

    // Get pending readings
    @GetMapping("/pending")
    public List<EnergyReading> getPendingReadings() {
        return energyReadingService.getPendingReadings();
    }

    // Approve reading
    @PutMapping("/{id}/approve")
    public ResponseEntity<String> approveReading(
            @PathVariable long id) {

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

