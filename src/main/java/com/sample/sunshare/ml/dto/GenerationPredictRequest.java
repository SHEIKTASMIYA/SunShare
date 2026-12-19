package com.sample.sunshare.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record GenerationPredictRequest(
        @JsonProperty("target_month") int targetMonth,
        @JsonProperty("target_year") int targetYear,
        @JsonProperty("installation_capacity_kw") double installationCapacityKw,
        @JsonProperty("daily_irradiation_kwh_m2") Double dailyIrradiationKwhM2,
        @JsonProperty("ambient_temp_mean_c") Double ambientTempMeanC,
        @JsonProperty("ambient_temp_max_c") Double ambientTempMaxC,
        @JsonProperty("module_temp_mean_c") Double moduleTempMeanC,
        @JsonProperty("daylight_hours") Double daylightHours,
        @JsonProperty("weather_source") String weatherSource
) {}
