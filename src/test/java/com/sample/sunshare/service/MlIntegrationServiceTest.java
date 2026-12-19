package com.sample.sunshare.service;

import com.sample.sunshare.dao.AiStorageDAO;
import com.sample.sunshare.dao.CommunityDAO;
import com.sample.sunshare.dao.EnergyReadingDAO;
import com.sample.sunshare.dao.InstallationDAO;
import com.sample.sunshare.dao.UserDAO;
import com.sample.sunshare.ml.MlServiceClient;
import com.sample.sunshare.ml.MlServiceUnavailableException;
import com.sample.sunshare.ml.dto.ConsumptionPredictRequest;
import com.sample.sunshare.ml.dto.ConsumptionPredictResponse;
import com.sample.sunshare.model.Installation;
import com.sample.sunshare.model.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MlIntegrationServiceTest {

    @Mock
    private MlServiceClient mlServiceClient;
    @Mock
    private AiStorageDAO aiStorageDAO;
    @Mock
    private UserDAO userDAO;
    @Mock
    private InstallationDAO installationDAO;
    @Mock
    private EnergyReadingDAO energyReadingDAO;
    @Mock
    private CommunityDAO communityDAO;
    @Mock
    private AuthTokenService authTokenService;

    @InjectMocks
    private MlIntegrationService mlIntegrationService;

    private User prosumer;
    private User coordinator;

    @BeforeEach
    void setUp() {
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
    void nonCoordinatorCannotAccessAnotherUsersPredictions() {
        assertThrows(SecurityException.class,
                () -> mlIntegrationService.resolveTargetUserId(prosumer, 2L));
    }

    @Test
    void nonOwnerCannotAccessAnotherUsersInstallation() {
        Installation otherInst = new Installation();
        otherInst.setInstallationId(10L);
        otherInst.setUserId(99L);
        when(installationDAO.getInstallationById(10L)).thenReturn(otherInst);

        assertThrows(SecurityException.class,
                () -> mlIntegrationService.verifyInstallationOwnership(prosumer, 10L));
    }

    @Test
    void nonCoordinatorCannotReviewAnomalies() {
        when(authTokenService.verifyAndExtractUserId("Bearer token-1")).thenReturn(1L);
        when(userDAO.getUserById(1L)).thenReturn(prosumer);
        assertThrows(SecurityException.class,
                () -> mlIntegrationService.requireCoordinator("Bearer token-1"));
    }

    @Test
    void consumptionPredictionPreservesNullsAndDegradesGracefullyWhenMlUnavailable() {
        when(aiStorageDAO.getApprovedMonthlyHistoryForUser(1L, null, null)).thenReturn(List.of(
                Map.of("yr", 2026, "mo", 10, "generation_kwh", 400.0, "consumption_kwh", 250.0),
                new java.util.HashMap<>() {{
                    put("yr", 2026);
                    put("mo", 11);
                    put("generation_kwh", 420.0);
                    put("consumption_kwh", null);
                }},
                Map.of("yr", 2026, "mo", 12, "generation_kwh", 450.0, "consumption_kwh", 280.0)
        ));
        when(aiStorageDAO.getLatestPredictionForPeriod(1L, null, "CONSUMPTION", 2027, 1)).thenReturn(null);
        when(mlServiceClient.predictConsumption(any())).thenThrow(new MlServiceUnavailableException("down"));

        Map<String, Object> result = mlIntegrationService.predictConsumption(prosumer, 1L, null, 1, 2027, false);

        ArgumentCaptor<ConsumptionPredictRequest> captor = ArgumentCaptor.forClass(ConsumptionPredictRequest.class);
        verify(mlServiceClient).predictConsumption(captor.capture());
        assertEquals(List.of(250.0, 280.0), captor.getValue().historicalConsumptionKwh());
        assertEquals(false, result.get("mlAvailable"));
        assertNull(result.get("predictedConsumptionKwh"));
    }

    @Test
    void consumptionPredictionPersistsValidResponse() {
        when(aiStorageDAO.getApprovedMonthlyHistoryForUser(1L, null, null)).thenReturn(List.of(
                Map.of("yr", 2026, "mo", 10, "generation_kwh", 400.0, "consumption_kwh", 250.0)
        ));
        when(aiStorageDAO.getLatestPredictionForPeriod(1L, null, "CONSUMPTION", 2027, 1)).thenReturn(null);
        when(mlServiceClient.predictConsumption(any())).thenReturn(new ConsumptionPredictResponse(
                250.0, "2027-01", 210.0, 290.0, "1.0.0", "history_mean_fallback", true, 1, "Fallback mean."
        ));

        Map<String, Object> result = mlIntegrationService.predictConsumption(prosumer, 1L, null, 1, 2027, false);
        assertEquals(true, result.get("mlAvailable"));
        assertEquals(250.0, result.get("predictedConsumptionKwh"));
        verify(aiStorageDAO).savePredictionLog(eq(1L), isNull(), isNull(), eq("CONSUMPTION"),
                eq(2027), eq(1), eq(250.0), eq(210.0), eq(290.0), eq("1.0.0"),
                eq("history_mean_fallback"), eq(true), isNull(), eq("Fallback mean."));
    }
}
