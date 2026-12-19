package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record AnomalyDetectResponse(
        boolean anomaly,
        @JsonProperty("anomaly_score") Double anomalyScore,
        @JsonProperty("score_direction") String scoreDirection,
        @JsonProperty("model_version") String modelVersion,
        @JsonProperty("model_mode") String modelMode,
        @JsonProperty("requires_review") boolean requiresReview,
        List<String> flags,
        String explanation
) {}
