package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record ConsumptionPredictResponse(
        @JsonProperty("predicted_consumption_kwh") Double predictedConsumptionKwh,
        @JsonProperty("prediction_period") String predictionPeriod,
        @JsonProperty("lower_bound_kwh") Double lowerBoundKwh,
        @JsonProperty("upper_bound_kwh") Double upperBoundKwh,
        @JsonProperty("model_version") String modelVersion,
        @JsonProperty("model_mode") String modelMode,
        @JsonProperty("fallback_used") boolean fallbackUsed,
        @JsonProperty("input_history_months") int inputHistoryMonths,
        String explanation
) {}
