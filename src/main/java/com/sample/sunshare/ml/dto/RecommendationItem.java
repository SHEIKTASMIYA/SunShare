package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.Map;

public record RecommendationItem(
        String type,
        String priority,
        String title,
        String explanation,
        @JsonProperty("supporting_metrics") Map<String, Object> supportingMetrics,
        @JsonProperty("suggested_action") String suggestedAction,
        @JsonProperty("evidence_basis") String evidenceBasis
) {}
