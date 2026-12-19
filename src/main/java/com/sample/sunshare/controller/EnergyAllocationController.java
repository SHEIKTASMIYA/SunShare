
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.EnergyAllocation;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.service.EnergyAllocationService;

@RestController
@RequestMapping("/api/allocations")
public class EnergyAllocationController {

    @Autowired
    private EnergyAllocationService energyAllocationService;

    // Create energy allocation
    @PostMapping
    public ResponseEntity<String> createAllocation(
            @RequestBody EnergyAllocation allocation) {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        try {
            String result =
                    energyAllocationService.createAllocation(allocation);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Get all allocations
    @GetMapping
    public List<EnergyAllocation> getAllAllocations() {

        return energyAllocationService.getAllAllocations();
    }

    // Get allocation by ID
    @GetMapping("/{id}")
    public ResponseEntity<EnergyAllocation> getAllocationById(
            @PathVariable long id) {

        EnergyAllocation allocation =
                energyAllocationService.getAllocationById(id);

        if (allocation == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(allocation);
    }

    // Get allocations by offer
    @GetMapping("/offer/{offerId}")
    public List<EnergyAllocation> getAllocationsByOffer(
            @PathVariable long offerId) {

        return energyAllocationService.getAllocationsByOffer(offerId);
    }

    // Get allocations by request
    @GetMapping("/request/{requestId}")
    public List<EnergyAllocation> getAllocationsByRequest(
            @PathVariable long requestId) {

        return energyAllocationService.getAllocationsByRequest(requestId);
    }

    // Update allocation status
    @PutMapping("/{id}/status")
    public ResponseEntity<String> updateAllocationStatus(
            @PathVariable long id,
            @RequestParam String status) {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        try {
            String result =
                    energyAllocationService.updateAllocationStatus(
                            id, status);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

