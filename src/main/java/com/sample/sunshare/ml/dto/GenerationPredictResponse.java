package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record GenerationPredictResponse(
        @JsonProperty("predicted_generation_kwh") double predictedGenerationKwh,
        @JsonProperty("predicted_daily_kwh") double predictedDailyKwh,
        @JsonProperty("prediction_period") String predictionPeriod,
        @JsonProperty("lower_bound_kwh") Double lowerBoundKwh,
        @JsonProperty("upper_bound_kwh") Double upperBoundKwh,
        @JsonProperty("model_version") String modelVersion,
        @JsonProperty("model_mode") String modelMode,
        @JsonProperty("fallback_used") boolean fallbackUsed,
        @JsonProperty("weather_source") String weatherSource,
        String explanation
) {}
