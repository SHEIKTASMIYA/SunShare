package com.sample.sunshare.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.model.ReadingReview;
import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.security.AuthenticatedUser;
import com.sample.sunshare.service.ReadingReviewService;

@RestController
@RequestMapping("/api/reading-reviews")
public class ReadingReviewController {

    @Autowired
    private ReadingReviewService readingReviewService;

    // Get all reviews
    @GetMapping
    public ResponseEntity<List<ReadingReview>> getAllReviews() {
        return ResponseEntity.ok(readingReviewService.getAllReviews());
    }

    // Get review by ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getReviewById(@PathVariable long id) {
        try {
            ReadingReview review = readingReviewService.getReviewById(id);

            if (review == null) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(review);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Get reviews by reading ID
    @GetMapping("/reading/{readingId}")
    public ResponseEntity<?> getReviewsByReading(@PathVariable long readingId) {
        try {
            return ResponseEntity.ok(
                    readingReviewService.getReviewsByReading(readingId));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Add review
    @PostMapping
    public ResponseEntity<?> addReview(@RequestBody ReadingReview review) {
        AuthenticatedUser coordinator = AuthContextHolder.requireAnyRole("COORDINATOR");
        review.setCoordinatorId(coordinator.userId());
        try {
            readingReviewService.addReview(review);
            return ResponseEntity.ok("Reading review submitted successfully");

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}