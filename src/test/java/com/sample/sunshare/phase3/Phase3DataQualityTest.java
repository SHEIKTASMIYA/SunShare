package com.sample.sunshare.phase3;

import com.sample.sunshare.config.GlobalExceptionHandler;
import com.sample.sunshare.controller.EnergyReadingController;
import com.sample.sunshare.dao.EnergyReadingDAO;
import com.sample.sunshare.dao.InstallationDAO;
import com.sample.sunshare.dao.UserDAO;
import com.sample.sunshare.model.EnergyReading;
import com.sample.sunshare.model.Installation;
import com.sample.sunshare.model.User;
import com.sample.sunshare.security.AuthInterceptor;
import com.sample.sunshare.service.AuthTokenService;
import com.sample.sunshare.service.EnergyReadingService;
import com.sample.sunshare.service.InstallationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class Phase3DataQualityTest {

    @Mock private EnergyReadingDAO energyReadingDAO;
    @Mock private InstallationDAO installationDAO;
    @Mock private InstallationService installationService;
    @Mock private UserDAO userDAO;

    @InjectMocks private EnergyReadingService energyReadingService;

    private AuthTokenService authTokenService;
    private MockMvc mockMvc;

    private User prosumer;
    private User coordinator;
    private Installation installation;

    @BeforeEach
    void setUp() {
        authTokenService = new AuthTokenService("phase3-test-hmac-secret");

        EnergyReadingController readingController = new EnergyReadingController();
        ReflectionTestUtils.setField(readingController, "energyReadingService", energyReadingService);
        ReflectionTestUtils.setField(readingController, "installationService", installationService);

        AuthInterceptor interceptor = new AuthInterceptor();
        ReflectionTestUtils.setField(interceptor, "authTokenService", authTokenService);
        ReflectionTestUtils.setField(interceptor, "userDAO", userDAO);

        mockMvc = MockMvcBuilders
                .standaloneSetup(readingController)
                .addInterceptors(interceptor)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        coordinator = new User();
        coordinator.setUserId(1L);
        coordinator.setRole("COORDINATOR");
        coordinator.setAccountStatus("ACTIVE");

        prosumer = new User();
        prosumer.setUserId(2L);
        prosumer.setRole("PROSUMER");
        prosumer.setAccountStatus("ACTIVE");

        installation = new Installation();
        installation.setInstallationId(10L);
        installation.setUserId(2L);
        installation.setCommunityId(1L);
        installation.setInstallationName("Arjun Rooftop");
        installation.setCapacityKw(5.0);
    }

    private EnergyReading validReading() {
        EnergyReading r = new EnergyReading();
        r.setUserId(2L);
        r.setInstallationId(10L);
        r.setCommunityId(1L);
        r.setReadingSource("INSTALLATION");
        r.setPeriodStart(LocalDate.of(2026, 11, 1));
        r.setPeriodEnd(LocalDate.of(2026, 11, 30));
        r.setGenerationKwh(new BigDecimal("450.00"));
        r.setConsumptionKwh(new BigDecimal("250.00"));
        return r;
    }

    @Test
    void rejectsOverlappingActiveReading() {
        EnergyReading r = validReading();
        when(installationDAO.getInstallationById(10L)).thenReturn(installation);
        when(energyReadingDAO.existsOverlappingReading(
                2L, "INSTALLATION", 10L, r.getPeriodStart(), r.getPeriodEnd()))
                .thenReturn(true);

        assertThrows(DuplicateKeyException.class, () -> energyReadingService.addReading(r));
        verify(energyReadingDAO, never()).addReading(any());
    }

    @Test
    void allowsResubmissionWhenOnlyRejectedReadingExists() {
        EnergyReading r = validReading();
        when(installationDAO.getInstallationById(10L)).thenReturn(installation);
        // existsOverlappingReading filters status IN ('PENDING','APPROVED'), so returns false for REJECTED
        when(energyReadingDAO.existsOverlappingReading(
                2L, "INSTALLATION", 10L, r.getPeriodStart(), r.getPeriodEnd()))
                .thenReturn(false);
        when(energyReadingDAO.addReading(r)).thenReturn(1);

        int rows = energyReadingService.addReading(r);
        assertEquals(1, rows);
    }

    @Test
    void rejectsPhysicallyImpossibleGenerationExceedingCapacityTimes24TimesDays() {
        EnergyReading r = validReading();
        // 5 kW * 24h * 30 days = 3600 kWh max; 3700 kWh is physically impossible
        r.setGenerationKwh(new BigDecimal("3700.00"));
        when(installationDAO.getInstallationById(10L)).thenReturn(installation);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class, () -> energyReadingService.addReading(r));
        assertTrue(ex.getMessage().contains("exceeds physical maximum"));
        verify(energyReadingDAO, never()).addReading(any());
    }

    @Test
    void rejectsGridExportExceedingGeneration() {
        EnergyReading r = validReading();
        r.setGenerationKwh(new BigDecimal("400.00"));
        r.setGridExportKwh(new BigDecimal("450.00"));

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class, () -> energyReadingService.addReading(r));
        assertTrue(ex.getMessage().contains("Grid export cannot exceed total generation"));
    }

    @Test
    void rejectsSelfConsumptionExceedingGeneration() {
        EnergyReading r = validReading();
        r.setGenerationKwh(new BigDecimal("400.00"));
        r.setSelfConsumptionKwh(new BigDecimal("420.00"));

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class, () -> energyReadingService.addReading(r));
        assertTrue(ex.getMessage().contains("Self-consumption cannot exceed total generation"));
    }

    @Test
    void computesMissingMonthsAndCompletenessPercentage() {
        YearMonth threeMonthsAgo = YearMonth.now().minusMonths(3);
        YearMonth twoMonthsAgo = YearMonth.now().minusMonths(2);
        installation.setCommissioningDate(threeMonthsAgo.atDay(1));

        EnergyReading approved = new EnergyReading();
        approved.setPeriodStart(threeMonthsAgo.atDay(1));
        approved.setStatus("APPROVED");

        EnergyReading rejected = new EnergyReading();
        rejected.setPeriodStart(twoMonthsAgo.atDay(1));
        rejected.setStatus("REJECTED");

        when(installationDAO.getInstallationsByUser(2L)).thenReturn(List.of(installation));
        when(energyReadingDAO.getReadingsByInstallation(10L)).thenReturn(List.of(approved, rejected));

        List<Map<String, Object>> result = energyReadingService.getDataQualitySummary(2L, false, null);
        assertEquals(1, result.size());
        Map<String, Object> item = result.get(0);
        assertEquals(3, item.get("expectedMonthsCount"));
        assertEquals(List.of(threeMonthsAgo.toString()), item.get("approvedMonths"));
        @SuppressWarnings("unchecked")
        List<String> missing = (List<String>) item.get("missingMonths");
        assertTrue(missing.contains(twoMonthsAgo.toString()));
        assertTrue(missing.contains(YearMonth.now().minusMonths(1).toString()));
    }

    @Test
    void qualityEndpointRequiresAuthAndScopesByRole() throws Exception {
        mockMvc.perform(get("/api/readings/quality"))
                .andExpect(status().isUnauthorized());

        String prosumerToken = authTokenService.issueToken(prosumer);
        when(userDAO.getUserById(2L)).thenReturn(prosumer);
        when(installationDAO.getInstallationsByUser(2L)).thenReturn(List.of(installation));
        when(energyReadingDAO.getReadingsByInstallation(10L)).thenReturn(List.of());

        mockMvc.perform(get("/api/readings/quality")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].installationId").value(10))
                .andExpect(jsonPath("$[0].userId").value(2));

        String coordToken = authTokenService.issueToken(coordinator);
        when(userDAO.getUserById(1L)).thenReturn(coordinator);
        when(installationDAO.getAllInstallations()).thenReturn(List.of(installation));

        mockMvc.perform(get("/api/readings/quality")
                        .header("Authorization", "Bearer " + coordToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].installationId").value(10));
    }
}
