package com.sample.sunshare.service;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

class WeatherServiceTest {

    @Test
    void returnsUnavailableWhenApiKeyIsBlank() {
        WeatherService service = new WeatherService("https://api.weatherapi.com/v1", "", "Hyderabad");
        assertFalse(service.isConfigured());

        WeatherService.WeatherContext ctx = service.fetchWeatherContext(null);
        assertFalse(ctx.available());
        assertEquals("Hyderabad", ctx.location());
        assertEquals("not_provided", ctx.weatherSource());
    }

    @Test
    void parsesWeatherApiForecastJsonCorrectly() throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/forecast.json", exchange -> {
            byte[] resp = """
                    {
                      "forecast": {
                        "forecastday": [
                          {
                            "date": "2026-12-19",
                            "day": {
                              "maxtemp_c": 31.4,
                              "avgtemp_c": 25.2,
                              "condition": { "text": "Sunny" }
                            },
                            "astro": {
                              "sunrise": "06:30 AM",
                              "sunset": "06:00 PM"
                            }
                          }
                        ]
                      }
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
            WeatherService service = new WeatherService(
                    "http://127.0.0.1:" + port + "/v1",
                    "test-weather-key",
                    "Hyderabad"
            );
            assertTrue(service.isConfigured());

            WeatherService.WeatherContext ctx = service.fetchWeatherContext("Vijayawada");
            assertTrue(ctx.available());
            assertEquals("Vijayawada", ctx.location());
            assertEquals(25.2, ctx.ambientTempMeanC());
            assertEquals(31.4, ctx.ambientTempMaxC());
            assertEquals(11.5, ctx.daylightHours());
            assertEquals("Sunny", ctx.conditionText());
            assertEquals("weatherapi.com", ctx.weatherSource());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void degradesGracefullyWhenWeatherApiIsUnreachable() {
        WeatherService service = new WeatherService("http://127.0.0.1:59998/v1", "test-key", "Hyderabad");
        WeatherService.WeatherContext ctx = service.fetchWeatherContext("Hyderabad");
        assertFalse(ctx.available());
        assertEquals("not_provided", ctx.weatherSource());
    }
}
