package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.Community;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.service.CommunityService;

@RestController
@RequestMapping("/api/communities")
public class CommunityController {

    @Autowired
    private CommunityService communityService;

    // Get all communities
    @GetMapping
    public ResponseEntity<List<Community>> getAllCommunities() {
        return ResponseEntity.ok(communityService.getAllCommunities());
    }

    // Get community by ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getCommunityById(@PathVariable long id) {
        try {
            Community community = communityService.getCommunityById(id);

            if (community == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(community);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Create community
    @PostMapping
    public ResponseEntity<?> addCommunity(@RequestBody Community community) {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        try {
            communityService.addCommunity(community);
            return ResponseEntity.ok("Community created successfully");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Update community
    @PutMapping("/{id}")
    public ResponseEntity<?> updateCommunity(
            @PathVariable long id,
            @RequestBody Community community) {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        try {
            communityService.updateCommunity(id, community);
            return ResponseEntity.ok("Community updated successfully");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Delete community
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteCommunity(@PathVariable long id) {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        try {
            communityService.deleteCommunity(id);
            return ResponseEntity.ok("Community deleted successfully");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}