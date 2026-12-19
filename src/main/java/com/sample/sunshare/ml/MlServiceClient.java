package com.sample.sunshare.ml;

import com.sample.sunshare.ml.dto.AnomalyDetectRequest;
import com.sample.sunshare.ml.dto.AnomalyDetectResponse;
import com.sample.sunshare.ml.dto.ConsumptionPredictRequest;
import com.sample.sunshare.ml.dto.ConsumptionPredictResponse;
import com.sample.sunshare.ml.dto.GenerationPredictRequest;
import com.sample.sunshare.ml.dto.GenerationPredictResponse;
import com.sample.sunshare.ml.dto.HealthResponse;
import com.sample.sunshare.ml.dto.ModelsStatusResponse;
import com.sample.sunshare.ml.dto.RecommendationsRequest;
import com.sample.sunshare.ml.dto.RecommendationsResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;

/**
 * Internal HTTP client for communicating with the Python FastAPI SunShare ML service.
 * React must never call FastAPI directly; all calls flow through Spring Boot.
 */
@Service
public class MlServiceClient {

    private final RestClient restClient;
    private final String baseUrl;

    public MlServiceClient(
            @Value("${sunshare.ml.base-url:http://127.0.0.1:8000}") String baseUrl,
            @Value("${sunshare.ml.internal-api-key:}") String internalApiKey,
            @Value("${sunshare.ml.connect-timeout-ms:2000}") int connectTimeoutMs,
            @Value("${sunshare.ml.read-timeout-ms:8000}") int readTimeoutMs
    ) {
        this.baseUrl = baseUrl;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(connectTimeoutMs));
        factory.setReadTimeout(Duration.ofMillis(readTimeoutMs));

        RestClient.Builder builder = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .defaultHeader("Content-Type", MediaType.APPLICATION_JSON_VALUE);

        if (internalApiKey != null && !internalApiKey.isBlank()) {
            builder.defaultHeader("X-Internal-API-Key", internalApiKey.trim());
        }

        this.restClient = builder.build();
    }

    public HealthResponse getHealth() {
        return get("/health", HealthResponse.class);
    }

    public ModelsStatusResponse getModelsStatus() {
        return get("/ml/models/status", ModelsStatusResponse.class);
    }

    public AnomalyDetectResponse detectAnomaly(AnomalyDetectRequest request) {
        return post("/ml/anomaly/detect", request, AnomalyDetectResponse.class);
    }

    public ConsumptionPredictResponse predictConsumption(ConsumptionPredictRequest request) {
        return post("/ml/consumption/predict", request, ConsumptionPredictResponse.class);
    }

    public GenerationPredictResponse predictGeneration(GenerationPredictRequest request) {
        return post("/ml/generation/predict", request, GenerationPredictResponse.class);
    }

    public RecommendationsResponse generateRecommendations(RecommendationsRequest request) {
        return post("/ml/recommendations/generate", request, RecommendationsResponse.class);
    }

    public String getBaseUrl() {
        return baseUrl;
    }

    private <T> T get(String uri, Class<T> responseType) {
        try {
            return restClient.get()
                    .uri(uri)
                    .retrieve()
                    .body(responseType);
        } catch (RestClientException ex) {
            throw new MlServiceUnavailableException("SunShare ML service GET " + uri + " failed: " + ex.getMessage(), ex);
        }
    }

    private <T> T post(String uri, Object body, Class<T> responseType) {
        try {
            return restClient.post()
                    .uri(uri)
                    .body(body)
                    .retrieve()
                    .body(responseType);
        } catch (RestClientException ex) {
            throw new MlServiceUnavailableException("SunShare ML service POST " + uri + " failed: " + ex.getMessage(), ex);
        }
    }
}
