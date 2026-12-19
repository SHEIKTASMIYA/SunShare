package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record ModelStatusItem(
        String name,
        boolean loaded,
        @JsonProperty("model_version") String modelVersion,
        @JsonProperty("training_dataset") String trainingDataset,
        @JsonProperty("training_date") String trainingDate,
        @JsonProperty("model_type") String modelType,
        @JsonProperty("live_inference_mode") String liveInferenceMode,
        @JsonProperty("production_ready") boolean productionReady,
        String error
) {}
