package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record ConsumptionPredictRequest(
        @JsonProperty("target_month") int targetMonth,
        @JsonProperty("target_year") int targetYear,
        @JsonProperty("historical_consumption_kwh") List<Double> historicalConsumptionKwh,
        @JsonProperty("prev_year_same_month_kwh") Double prevYearSameMonthKwh
) {}
