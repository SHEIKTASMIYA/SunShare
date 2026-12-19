package com.sample.sunshare.ml;

import com.sample.sunshare.ml.dto.AnomalyDetectRequest;
import com.sample.sunshare.ml.dto.AnomalyDetectResponse;
import com.sample.sunshare.ml.dto.HealthResponse;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class MlServiceClientTest {

    @Test
    void throwsMlServiceUnavailableExceptionWhenPortUnreachable() {
        MlServiceClient client = new MlServiceClient("http://127.0.0.1:59999", "", 500, 500);
        assertThrows(MlServiceUnavailableException.class, client::getHealth);
    }

    @Test
    void sendsInternalApiKeyAndParsesAnomalyResponse() throws IOException {
        AtomicReference<String> capturedApiKey = new AtomicReference<>();
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/health", exchange -> {
            byte[] resp = """
                    {"status":"ok","service":"sunshare-ml","version":"1.0.0","models_loaded":{"anomaly":true}}
                    """.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, resp.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(resp);
            }
        });
        server.createContext("/ml/anomaly/detect", exchange -> {
            capturedApiKey.set(exchange.getRequestHeaders().getFirst("X-Internal-API-Key"));
            byte[] resp = """
                    {
                      "anomaly": true,
                      "anomaly_score": 0.95,
                      "score_direction": "higher_means_more_anomalous",
                      "model_version": "1.0.0",
                      "model_mode": "monthly_statistical_fallback",
                      "requires_review": true,
                      "flags": ["CONSUMPTION_HIGH_OUTLIER"],
                      "explanation": "Flagged for coordinator review."
                    }
                    """.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, resp.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(resp);
            }
        });
        server.start();

        try {
            int port = server.getAddress().getPort();
            MlServiceClient client = new MlServiceClient(
                    "http://127.0.0.1:" + port,
                    "secret-test-key",
                    2000,
                    2000
            );

            HealthResponse health = client.getHealth();
            assertNotNull(health);
            assertEquals("ok", health.status());
            assertTrue(health.modelsLoaded().get("anomaly"));

            AnomalyDetectResponse anomaly = client.detectAnomaly(new AnomalyDetectRequest(
                    5, 2026, 400.0, 950.0, 5.0,
                    List.of(390.0, 410.0), List.of(250.0, 260.0), "PENDING"
            ));
            assertNotNull(anomaly);
            assertTrue(anomaly.anomaly());
            assertTrue(anomaly.requiresReview());
            assertEquals("secret-test-key", capturedApiKey.get());
            assertEquals(List.of("CONSUMPTION_HIGH_OUTLIER"), anomaly.flags());
        } finally {
            server.stop(0);
        }
    }
}
