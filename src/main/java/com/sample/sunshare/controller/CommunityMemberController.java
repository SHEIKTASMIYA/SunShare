package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.CommunityMember;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.security.AuthenticatedUser;
import com.sample.sunshare.service.CommunityMemberService;

@RestController
@RequestMapping("/api/community-members")
public class CommunityMemberController {

    @Autowired
    private CommunityMemberService communityMemberService;

    // Get all memberships
    @GetMapping
    public ResponseEntity<List<CommunityMember>> getAllMembers() {
        return ResponseEntity.ok(communityMemberService.getAllMembers());
    }

    // Get membership by ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getMemberById(@PathVariable long id) {
        try {
            CommunityMember member = communityMemberService.getMemberById(id);

            if (member == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(member);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Get members by community
    @GetMapping("/community/{communityId}")
    public ResponseEntity<?> getMembersByCommunity(@PathVariable long communityId) {
        try {
            return ResponseEntity.ok(
                    communityMemberService.getMembersByCommunity(communityId));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Get memberships by user
    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getMembersByUser(@PathVariable long userId) {
        try {
            return ResponseEntity.ok(
                    communityMemberService.getMembersByUser(userId));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Join a community
    @PostMapping
    public ResponseEntity<?> addMember(@RequestBody CommunityMember member) {
        AuthenticatedUser caller = AuthContextHolder.requireUser();
        if (!caller.isCoordinator()) {
            member.setUserId(caller.userId());
        }
        try {
            communityMemberService.addMember(member);
            return ResponseEntity.ok("User joined community successfully");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Update membership status
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateMembershipStatus(
            @PathVariable long id,
            @RequestParam String status) {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        try {
            communityMemberService.updateMembershipStatus(id, status);
            return ResponseEntity.ok("Membership status updated successfully");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Remove membership
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteMember(@PathVariable long id) {
        CommunityMember existing = communityMemberService.getMemberById(id);
        if (existing != null) {
            AuthContextHolder.requireSelfOrCoordinator(existing.getUserId());
        }
        try {
            communityMemberService.deleteMember(id);
            return ResponseEntity.ok("Membership removed successfully");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
