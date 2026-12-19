
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.EnergyRequest;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.security.AuthenticatedUser;
import com.sample.sunshare.security.ForbiddenException;
import com.sample.sunshare.service.EnergyRequestService;

@RestController
@RequestMapping("/api/requests")
public class EnergyRequestController {

    @Autowired
    private EnergyRequestService energyRequestService;

    // Create energy request
    @PostMapping
    public ResponseEntity<String> createRequest(
            @RequestBody EnergyRequest request) {

        AuthenticatedUser caller = AuthContextHolder.requireUser();
        if (!caller.isCoordinator()) {
            request.setUserId(caller.userId());
        }

        try {
            String result =
                    energyRequestService.createRequest(request);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Get all requests
    @GetMapping
    public List<EnergyRequest> getAllRequests() {

        return energyRequestService.getAllRequests();
    }

    // Get request by ID
    @GetMapping("/{id}")
    public ResponseEntity<EnergyRequest> getRequestById(
            @PathVariable long id) {

        EnergyRequest request =
                energyRequestService.getRequestById(id);

        if (request == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(request);
    }

    // Get requests by user
    @GetMapping("/user/{userId}")
    public List<EnergyRequest> getRequestsByUser(
            @PathVariable long userId) {

        AuthContextHolder.requireSelfOrCoordinator(userId);
        return energyRequestService.getRequestsByUser(userId);
    }

    // Get requests by community
    @GetMapping("/community/{communityId}")
    public List<EnergyRequest> getRequestsByCommunity(
            @PathVariable long communityId) {

        return energyRequestService.getRequestsByCommunity(communityId);
    }

    // Update request status
    @PutMapping("/{id}/status")
    public ResponseEntity<String> updateRequestStatus(
            @PathVariable long id,
            @RequestParam String status) {

        AuthenticatedUser caller = AuthContextHolder.requireUser();
        EnergyRequest existing = energyRequestService.getRequestById(id);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        boolean isSelfCancel = existing.getUserId() == caller.userId() && "CANCELLED".equalsIgnoreCase(status);
        if (!caller.isCoordinator() && !isSelfCancel) {
            throw new ForbiddenException("Only a coordinator can approve, reject, or allocate requests.");
        }

        try {
            String result =
                    energyRequestService.updateRequestStatus(id, status);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
