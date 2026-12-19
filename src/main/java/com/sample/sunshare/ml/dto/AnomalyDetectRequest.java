package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record AnomalyDetectRequest(
        @JsonProperty("reporting_month") int reportingMonth,
        @JsonProperty("reporting_year") int reportingYear,
        @JsonProperty("generation_kwh") Double generationKwh,
        @JsonProperty("consumption_kwh") Double consumptionKwh,
        @JsonProperty("installation_capacity_kw") Double installationCapacityKw,
        @JsonProperty("historical_generation_kwh") List<Double> historicalGenerationKwh,
        @JsonProperty("historical_consumption_kwh") List<Double> historicalConsumptionKwh,
        @JsonProperty("reading_status") String readingStatus
) {}
