package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.Map;

public record HealthResponse(
        String status,
        String service,
        String version,
        @JsonProperty("models_loaded") Map<String, Boolean> modelsLoaded
) {}
