
package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.CommunityPost;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.security.AuthenticatedUser;
import com.sample.sunshare.security.ForbiddenException;
import com.sample.sunshare.service.CommunityPostService;

@RestController
@RequestMapping("/api/community-posts")
public class CommunityPostController {

    @Autowired
    private CommunityPostService communityPostService;

    @GetMapping
    public List<CommunityPost> getAllPosts() {
        return communityPostService.getAllPosts();
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPostById(@PathVariable long id) {
        try {
            CommunityPost post = communityPostService.getPostById(id);

            if (post == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(post);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/community/{communityId}")
    public List<CommunityPost> getPostsByCommunity(
            @PathVariable long communityId) {
        return communityPostService.getPostsByCommunity(communityId);
    }

    @GetMapping("/user/{userId}")
    public List<CommunityPost> getPostsByCreator(
            @PathVariable long userId) {
        return communityPostService.getPostsByCreator(userId);
    }

    @PostMapping
    public ResponseEntity<String> addPost(@RequestBody CommunityPost post) {
        AuthenticatedUser caller = AuthContextHolder.requireUser();
        post.setCreatedBy(caller.userId());
        try {
            communityPostService.addPost(post);
            return ResponseEntity.ok("Community post created successfully");
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<String> updatePost(
            @PathVariable long id,
            @RequestBody CommunityPost post) {
        AuthenticatedUser caller = AuthContextHolder.requireUser();
        CommunityPost existing = communityPostService.getPostById(id);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        if (existing.getCreatedBy() != caller.userId() && !caller.isCoordinator()) {
            throw new ForbiddenException("You do not own this community post.");
        }
        if (!caller.isCoordinator()) {
            post.setCreatedBy(existing.getCreatedBy());
        }
        try {
            int result = communityPostService.updatePost(id, post);

            if (result > 0) {
                return ResponseEntity.ok("Community post updated successfully");
            }

            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<String> updatePostStatus(
            @PathVariable long id,
            @RequestParam String status) {
        AuthContextHolder.requireAnyRole("COORDINATOR");
        try {
            int result = communityPostService.updatePostStatus(id, status);

            if (result > 0) {
                return ResponseEntity.ok("Post status updated successfully");
            }

            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<String> deletePost(@PathVariable long id) {
        AuthenticatedUser caller = AuthContextHolder.requireUser();
        CommunityPost existing = communityPostService.getPostById(id);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        if (existing.getCreatedBy() != caller.userId() && !caller.isCoordinator()) {
            throw new ForbiddenException("You do not own this community post.");
        }
        try {
            int result = communityPostService.deletePost(id);

            if (result > 0) {
                return ResponseEntity.ok("Community post deleted successfully");
            }

            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
