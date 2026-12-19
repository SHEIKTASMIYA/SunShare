package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import java.util.Map;

public record RecommendationsRequest(
        @JsonProperty("prediction_period") String predictionPeriod,
        @JsonProperty("predicted_consumption_kwh") Double predictedConsumptionKwh,
        @JsonProperty("predicted_generation_kwh") Double predictedGenerationKwh,
        @JsonProperty("latest_approved_consumption_kwh") Double latestApprovedConsumptionKwh,
        @JsonProperty("latest_approved_generation_kwh") Double latestApprovedGenerationKwh,
        @JsonProperty("historical_consumption_kwh") List<Double> historicalConsumptionKwh,
        @JsonProperty("historical_generation_kwh") List<Double> historicalGenerationKwh,
        @JsonProperty("installation_capacity_kw") Double installationCapacityKw,
        @JsonProperty("anomaly_detected") boolean anomalyDetected,
        @JsonProperty("anomaly_score") Double anomalyScore,
        @JsonProperty("anomaly_explanation") String anomalyExplanation,
        @JsonProperty("weather_context") Map<String, Object> weatherContext
) {}
