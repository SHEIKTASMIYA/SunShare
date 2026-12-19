package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record RecommendationsResponse(
        @JsonProperty("rules_version") String rulesVersion,
        @JsonProperty("prediction_period") String predictionPeriod,
        List<RecommendationItem> recommendations,
        String disclaimer
) {}
