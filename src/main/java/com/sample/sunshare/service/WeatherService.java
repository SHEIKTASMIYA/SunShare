package com.sample.sunshare.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Integrates WeatherAPI.com (forecast.json) to supply real ambient temperature
 * and daylight hours for solar generation forecasting without inventing values.
 */
@Service
public class WeatherService {

    private static final Logger log = LoggerFactory.getLogger(WeatherService.class);
    private static final DateTimeFormatter ASTRO_TIME_FMT =
            DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH);

    public record WeatherContext(
            boolean available,
            String location,
            Double ambientTempMeanC,
            Double ambientTempMaxC,
            Double daylightHours,
            String conditionText,
            String weatherSource
    ) {
        public static WeatherContext unavailable(String location) {
            return new WeatherContext(false, location, null, null, null, null, "not_provided");
        }
    }

    private final RestClient restClient;
    private final String apiKey;
    private final String defaultLocation;

    public WeatherService(
            @Value("${sunshare.weather.base-url:https://api.weatherapi.com/v1}") String baseUrl,
            @Value("${sunshare.weather.api-key:}") String apiKey,
            @Value("${sunshare.weather.default-location:Hyderabad}") String defaultLocation
    ) {
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.defaultLocation = defaultLocation != null && !defaultLocation.isBlank()
                ? defaultLocation.trim()
                : "Hyderabad";

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(2000));
        factory.setReadTimeout(Duration.ofMillis(5000));

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isBlank();
    }

    public WeatherContext fetchWeatherContext(String location) {
        String effectiveLocation = (location != null && !location.isBlank())
                ? location.trim()
                : defaultLocation;

        if (!isConfigured()) {
            return WeatherContext.unavailable(effectiveLocation);
        }

        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> body = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/forecast.json")
                            .queryParam("key", apiKey)
                            .queryParam("q", effectiveLocation)
                            .queryParam("days", 1)
                            .queryParam("aqi", "no")
                            .queryParam("alerts", "no")
                            .build())
                    .retrieve()
                    .body(Map.class);

            if (body == null) {
                return WeatherContext.unavailable(effectiveLocation);
            }

            Double avgTempC = null;
            Double maxTempC = null;
            Double daylightHours = null;
            String conditionText = null;

            Object forecastObj = body.get("forecast");
            if (forecastObj instanceof Map<?, ?> forecastMap) {
                Object daysObj = forecastMap.get("forecastday");
                if (daysObj instanceof List<?> daysList && !daysList.isEmpty()
                        && daysList.get(0) instanceof Map<?, ?> firstDay) {
                    Object dayObj = firstDay.get("day");
                    if (dayObj instanceof Map<?, ?> dayMap) {
                        avgTempC = toDouble(dayMap.get("avgtemp_c"));
                        maxTempC = toDouble(dayMap.get("maxtemp_c"));
                        Object condObj = dayMap.get("condition");
                        if (condObj instanceof Map<?, ?> condMap && condMap.get("text") != null) {
                            conditionText = condMap.get("text").toString();
                        }
                    }
                    Object astroObj = firstDay.get("astro");
                    if (astroObj instanceof Map<?, ?> astroMap) {
                        daylightHours = computeDaylightHours(
                                astroMap.get("sunrise") != null ? astroMap.get("sunrise").toString() : null,
                                astroMap.get("sunset") != null ? astroMap.get("sunset").toString() : null
                        );
                    }
                }
            }

            if (avgTempC == null && maxTempC == null && daylightHours == null) {
                return WeatherContext.unavailable(effectiveLocation);
            }

            return new WeatherContext(
                    true,
                    effectiveLocation,
                    avgTempC,
                    maxTempC,
                    daylightHours,
                    conditionText,
                    "weatherapi.com"
            );
        } catch (Exception ex) {
            log.warn("WeatherAPI.com lookup failed for location '{}': {}", effectiveLocation, ex.getMessage());
            return WeatherContext.unavailable(effectiveLocation);
        }
    }

    public Map<String, Object> getWeatherSummary(String location) {
        WeatherContext ctx = fetchWeatherContext(location);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("configured", isConfigured());
        out.put("available", ctx.available());
        out.put("location", ctx.location());
        out.put("ambientTempMeanC", ctx.ambientTempMeanC());
        out.put("ambientTempMaxC", ctx.ambientTempMaxC());
        out.put("daylightHours", ctx.daylightHours());
        out.put("conditionText", ctx.conditionText());
        out.put("weatherSource", ctx.weatherSource());
        if (!isConfigured()) {
            out.put("message", "WEATHER_API_KEY is not configured; set it via environment variable.");
        }
        return out;
    }

    private Double computeDaylightHours(String sunriseStr, String sunsetStr) {
        if (sunriseStr == null || sunsetStr == null) {
            return null;
        }
        try {
            LocalTime sunrise = LocalTime.parse(sunriseStr.trim().toUpperCase(Locale.ENGLISH), ASTRO_TIME_FMT);
            LocalTime sunset = LocalTime.parse(sunsetStr.trim().toUpperCase(Locale.ENGLISH), ASTRO_TIME_FMT);
            long minutes = Duration.between(sunrise, sunset).toMinutes();
            if (minutes <= 0) {
                return null;
            }
            return Math.round((minutes / 60.0) * 100.0) / 100.0;
        } catch (Exception ex) {
            return null;
        }
    }

    private Double toDouble(Object val) {
        if (val == null) return null;
        if (val instanceof Number n) return n.doubleValue();
        try {
            return Double.parseDouble(val.toString());
        } catch (NumberFormatException ex) {
            return null;
        }
    }
}
