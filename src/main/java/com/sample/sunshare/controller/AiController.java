package com.sample.sunshare.controller;

import com.sample.sunshare.model.User;
import com.sample.sunshare.service.MlIntegrationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    @Autowired
    private MlIntegrationService mlIntegrationService;

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @RequestParam(required = false) Long communityId,
            @RequestParam(required = false) Integer targetMonth,
            @RequestParam(required = false) Integer targetYear,
            @RequestParam(defaultValue = "false") boolean refresh
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            return ResponseEntity.ok(
                    mlIntegrationService.getDashboard(caller, communityId, targetMonth, targetYear, refresh));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @GetMapping("/models/status")
    public ResponseEntity<?> getModelsStatus(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            return ResponseEntity.ok(mlIntegrationService.getModelsStatus(caller));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        }
    }

    @GetMapping("/anomalies")
    public ResponseEntity<?> getAnomalies(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @RequestParam(required = false) Long communityId
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            return ResponseEntity.ok(mlIntegrationService.getAnomalies(caller, communityId));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        }
    }

    @PostMapping("/anomaly/check/{readingId}")
    public ResponseEntity<?> checkReadingAnomaly(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @PathVariable long readingId
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            return ResponseEntity.ok(mlIntegrationService.checkReadingAnomaly(caller, readingId));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @PatchMapping("/anomalies/{id}/review")
    public ResponseEntity<?> reviewAnomaly(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @PathVariable long id,
            @RequestBody Map<String, String> payload
    ) {
        try {
            User coordinator = mlIntegrationService.requireCoordinator(authorizationHeader);
            String reviewStatus = payload != null ? payload.get("reviewStatus") : null;
            String reviewNotes = payload != null ? payload.get("reviewNotes") : null;
            return ResponseEntity.ok(
                    mlIntegrationService.reviewAnomalyAlert(coordinator, id, reviewStatus, reviewNotes));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @GetMapping("/predictions/consumption")
    public ResponseEntity<?> getConsumptionPrediction(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) Long installationId,
            @RequestParam(required = false) Integer targetMonth,
            @RequestParam(required = false) Integer targetYear
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            return ResponseEntity.ok(
                    mlIntegrationService.predictConsumption(caller, userId, installationId, targetMonth, targetYear, false));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @PostMapping("/predictions/consumption")
    public ResponseEntity<?> runConsumptionPrediction(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @RequestBody(required = false) Map<String, Object> payload
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            Long userId = toLong(payload != null ? payload.get("userId") : null);
            Long installationId = toLong(payload != null ? payload.get("installationId") : null);
            Integer targetMonth = toInt(payload != null ? payload.get("targetMonth") : null);
            Integer targetYear = toInt(payload != null ? payload.get("targetYear") : null);
            return ResponseEntity.ok(
                    mlIntegrationService.predictConsumption(caller, userId, installationId, targetMonth, targetYear, true));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @GetMapping("/predictions/generation")
    public ResponseEntity<?> getGenerationPrediction(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @RequestParam(required = false) Long installationId,
            @RequestParam(required = false) Integer targetMonth,
            @RequestParam(required = false) Integer targetYear
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            return ResponseEntity.ok(
                    mlIntegrationService.predictGeneration(
                            caller, installationId, targetMonth, targetYear,
                            null, null, null, null, null, null, false));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @PostMapping("/predictions/generation")
    public ResponseEntity<?> runGenerationPrediction(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @RequestBody(required = false) Map<String, Object> payload
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            Long installationId = toLong(payload != null ? payload.get("installationId") : null);
            Integer targetMonth = toInt(payload != null ? payload.get("targetMonth") : null);
            Integer targetYear = toInt(payload != null ? payload.get("targetYear") : null);
            Double dailyIrradiation = toDouble(payload != null ? payload.get("dailyIrradiationKwhM2") : null);
            Double ambientTempMean = toDouble(payload != null ? payload.get("ambientTempMeanC") : null);
            Double ambientTempMax = toDouble(payload != null ? payload.get("ambientTempMaxC") : null);
            Double moduleTempMean = toDouble(payload != null ? payload.get("moduleTempMeanC") : null);
            Double daylightHours = toDouble(payload != null ? payload.get("daylightHours") : null);
            String weatherSource = payload != null && payload.get("weatherSource") != null
                    ? payload.get("weatherSource").toString()
                    : null;

            return ResponseEntity.ok(
                    mlIntegrationService.predictGeneration(
                            caller, installationId, targetMonth, targetYear,
                            dailyIrradiation, ambientTempMean, ambientTempMax,
                            moduleTempMean, daylightHours, weatherSource, true));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @GetMapping("/recommendations")
    public ResponseEntity<?> getRecommendations(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @RequestParam(defaultValue = "false") boolean includeDismissed
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            return ResponseEntity.ok(mlIntegrationService.getRecommendations(caller, includeDismissed));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        }
    }

    @PostMapping("/recommendations/generate")
    public ResponseEntity<?> generateRecommendations(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @RequestBody(required = false) Map<String, Object> payload
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            Long userId = toLong(payload != null ? payload.get("userId") : null);
            Long installationId = toLong(payload != null ? payload.get("installationId") : null);
            Integer targetMonth = toInt(payload != null ? payload.get("targetMonth") : null);
            Integer targetYear = toInt(payload != null ? payload.get("targetYear") : null);
            return ResponseEntity.ok(
                    mlIntegrationService.generateRecommendations(caller, userId, installationId, targetMonth, targetYear));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @PatchMapping("/recommendations/{id}/dismiss")
    public ResponseEntity<?> dismissRecommendation(
            @RequestHeader(value = "Authorization", required = false) String authorizationHeader,
            @PathVariable long id
    ) {
        try {
            User caller = mlIntegrationService.requireAuthenticatedUser(authorizationHeader);
            return ResponseEntity.ok(mlIntegrationService.dismissRecommendation(caller, id));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ex.getMessage());
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    private Long toLong(Object val) {
        if (val == null || val.toString().isBlank()) return null;
        return Long.parseLong(val.toString());
    }

    private Integer toInt(Object val) {
        if (val == null || val.toString().isBlank()) return null;
        return Integer.parseInt(val.toString());
    }

    private Double toDouble(Object val) {
        if (val == null || val.toString().isBlank()) return null;
        return Double.parseDouble(val.toString());
    }
}
