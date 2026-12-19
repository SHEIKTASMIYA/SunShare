
package com.sample.sunshare.controller;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.sunshare.security.AuthContextHolder;
import com.sample.sunshare.service.AnalyticsService;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    @Autowired
    private AnalyticsService analyticsService;

    // 1. Community energy summary
    @GetMapping("/community/{communityId}")
    public ResponseEntity<Map<String, Object>> getCommunityEnergySummary(
            @PathVariable Long communityId) {

        return ResponseEntity.ok(
            analyticsService.getCommunityEnergySummary(communityId)
        );
    }

    // 2. User-wise energy summary
    @GetMapping("/user/{userId}")
    public ResponseEntity<Map<String, Object>> getUserEnergySummary(
            @PathVariable Long userId) {
        AuthContextHolder.requireSelfOrCoordinator(userId);
        return ResponseEntity.ok(
            analyticsService.getUserEnergySummary(userId)
        );
    }

    // 3. Monthly energy summary
    @GetMapping("/monthly/{communityId}")
    public ResponseEntity<List<Map<String, Object>>> getMonthlyEnergySummary(
            @PathVariable Long communityId) {

        return ResponseEntity.ok(
            analyticsService.getMonthlyEnergySummary(communityId)
        );
    }

    // 4. Environmental impact
    @GetMapping("/environmental/{communityId}")
    public ResponseEntity<Map<String, Object>> getEnvironmentalImpact(
            @PathVariable Long communityId) {

        return ResponseEntity.ok(
            analyticsService.getEnvironmentalImpact(communityId)
        );
    }

    // 5. Community dashboard
    @GetMapping("/dashboard/{communityId}")
    public ResponseEntity<Map<String, Object>> getCommunityDashboard(
            @PathVariable Long communityId) {

        return ResponseEntity.ok(
            analyticsService.getCommunityDashboard(communityId)
        );
    }
}
