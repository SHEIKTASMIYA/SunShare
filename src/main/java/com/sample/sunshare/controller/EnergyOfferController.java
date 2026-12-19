
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.EnergyOffer;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.security.AuthenticatedUser;
import com.sample.sunshare.security.ForbiddenException;
import com.sample.sunshare.service.EnergyOfferService;

@RestController
@RequestMapping("/api/offers")
public class EnergyOfferController {

    @Autowired
    private EnergyOfferService energyOfferService;

    // Create energy offer
    @PostMapping
    public ResponseEntity<String> createOffer(
            @RequestBody EnergyOffer offer) {

        AuthenticatedUser caller = AuthContextHolder.requireAnyRole("PROSUMER", "COORDINATOR");
        if (!caller.isCoordinator()) {
            offer.setUserId(caller.userId());
        }

        try {
            String result = energyOfferService.createOffer(offer);
            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Get all offers
    @GetMapping
    public List<EnergyOffer> getAllOffers() {

        return energyOfferService.getAllOffers();
    }

    // Get offer by ID
    @GetMapping("/{id}")
    public ResponseEntity<EnergyOffer> getOfferById(
            @PathVariable long id) {

        EnergyOffer offer =
                energyOfferService.getOfferById(id);

        if (offer == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(offer);
    }

    // Get offers by user
    @GetMapping("/user/{userId}")
    public List<EnergyOffer> getOffersByUser(
            @PathVariable long userId) {

        AuthContextHolder.requireSelfOrCoordinator(userId);
        return energyOfferService.getOffersByUser(userId);
    }

    // Get offers by community
    @GetMapping("/community/{communityId}")
    public List<EnergyOffer> getOffersByCommunity(
            @PathVariable long communityId) {

        return energyOfferService.getOffersByCommunity(communityId);
    }

    // Update offer status
    @PutMapping("/{id}/status")
    public ResponseEntity<String> updateOfferStatus(
            @PathVariable long id,
            @RequestParam String status) {

        AuthenticatedUser caller = AuthContextHolder.requireUser();
        EnergyOffer existing = energyOfferService.getOfferById(id);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        if (existing.getUserId() != caller.userId() && !caller.isCoordinator()) {
            throw new ForbiddenException("You do not own this energy offer.");
        }

        try {
            String result =
                    energyOfferService.updateOfferStatus(id, status);

            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

