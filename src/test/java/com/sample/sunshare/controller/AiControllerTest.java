package com.sample.sunshare.controller;

import com.sample.sunshare.model.User;
import com.sample.sunshare.service.MlIntegrationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class AiControllerTest {

    @Mock
    private MlIntegrationService mlIntegrationService;

    @InjectMocks
    private AiController aiController;

    private MockMvc mockMvc;
    private User prosumer;
    private User coordinator;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(aiController).build();

        prosumer = new User();
        prosumer.setUserId(1L);
        prosumer.setRole("PROSUMER");
        prosumer.setAccountStatus("ACTIVE");

        coordinator = new User();
        coordinator.setUserId(4L);
        coordinator.setRole("COORDINATOR");
        coordinator.setAccountStatus("ACTIVE");
    }

    @Test
    void rejectsUnauthenticatedDashboardRequest() throws Exception {
        when(mlIntegrationService.requireAuthenticatedUser(isNull()))
                .thenThrow(new SecurityException("Missing or invalid Authorization Bearer token."));

        mockMvc.perform(get("/api/ai/dashboard"))
                .andExpect(status().isForbidden());
    }

    @Test
    void returnsDashboardForAuthenticatedProsumer() throws Exception {
        when(mlIntegrationService.requireAuthenticatedUser("Bearer valid-prosumer"))
                .thenReturn(prosumer);
        when(mlIntegrationService.getDashboard(eq(prosumer), isNull(), isNull(), isNull(), eq(false)))
                .thenReturn(Map.of(
                        "role", "PROSUMER",
                        "userId", 1L,
                        "predictionPeriod", "2027-01"
                ));

        mockMvc.perform(get("/api/ai/dashboard")
                        .header("Authorization", "Bearer valid-prosumer"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("PROSUMER"))
                .andExpect(jsonPath("$.predictionPeriod").value("2027-01"));
    }

    @Test
    void rejectsNonCoordinatorAnomalyReview() throws Exception {
        when(mlIntegrationService.requireCoordinator("Bearer valid-prosumer"))
                .thenThrow(new SecurityException("Coordinator role is required."));

        mockMvc.perform(patch("/api/ai/anomalies/10/review")
                        .header("Authorization", "Bearer valid-prosumer")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewStatus\":\"ACKNOWLEDGED\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void allowsCoordinatorAnomalyReviewAndRecommendationDismiss() throws Exception {
        when(mlIntegrationService.requireCoordinator("Bearer valid-coord"))
                .thenReturn(coordinator);
        when(mlIntegrationService.reviewAnomalyAlert(coordinator, 10L, "ACKNOWLEDGED", "Verified"))
                .thenReturn(Map.of("alert_id", 10L, "review_status", "ACKNOWLEDGED"));

        mockMvc.perform(patch("/api/ai/anomalies/10/review")
                        .header("Authorization", "Bearer valid-coord")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewStatus\":\"ACKNOWLEDGED\",\"reviewNotes\":\"Verified\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.review_status").value("ACKNOWLEDGED"));

        when(mlIntegrationService.requireAuthenticatedUser("Bearer valid-prosumer"))
                .thenReturn(prosumer);
        when(mlIntegrationService.dismissRecommendation(prosumer, 5L))
                .thenReturn(Map.of("recommendation_id", 5L, "status", "DISMISSED"));

        mockMvc.perform(patch("/api/ai/recommendations/5/dismiss")
                        .header("Authorization", "Bearer valid-prosumer"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DISMISSED"));
    }

    @Test
    void returnsModelsStatusAndPredictions() throws Exception {
        when(mlIntegrationService.requireAuthenticatedUser("Bearer valid-prosumer"))
                .thenReturn(prosumer);
        when(mlIntegrationService.getModelsStatus(prosumer))
                .thenReturn(Map.of("mlAvailable", true, "service", "sunshare-ml"));
        when(mlIntegrationService.getAnomalies(prosumer, null))
                .thenReturn(List.of());

        mockMvc.perform(get("/api/ai/models/status")
                        .header("Authorization", "Bearer valid-prosumer"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mlAvailable").value(true));

        mockMvc.perform(get("/api/ai/anomalies")
                        .header("Authorization", "Bearer valid-prosumer"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }
}
