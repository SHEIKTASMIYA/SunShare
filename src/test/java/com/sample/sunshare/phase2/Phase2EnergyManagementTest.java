package com.sample.sunshare.phase2;

import com.sample.sunshare.config.GlobalExceptionHandler;
import com.sample.sunshare.controller.EnergyAllocationController;
import com.sample.sunshare.controller.EnergyOfferController;
import com.sample.sunshare.controller.EnergyRequestController;
import com.sample.sunshare.dao.EnergyAllocationDAO;
import com.sample.sunshare.dao.EnergyOfferDAO;
import com.sample.sunshare.dao.EnergyReadingDAO;
import com.sample.sunshare.dao.EnergyRequestDAO;
import com.sample.sunshare.dao.NotificationDAO;
import com.sample.sunshare.dao.ReadingReviewDAO;
import com.sample.sunshare.dao.UserDAO;
import com.sample.sunshare.model.EnergyAllocation;
import com.sample.sunshare.model.EnergyOffer;
import com.sample.sunshare.model.EnergyReading;
import com.sample.sunshare.model.EnergyRequest;
import com.sample.sunshare.model.Notification;
import com.sample.sunshare.model.ReadingReview;
import com.sample.sunshare.model.User;
import com.sample.sunshare.security.AuthInterceptor;
import com.sample.sunshare.service.AuthTokenService;
import com.sample.sunshare.service.EnergyAllocationService;
import com.sample.sunshare.service.EnergyOfferService;
import com.sample.sunshare.service.EnergyReadingService;
import com.sample.sunshare.service.EnergyRequestService;
import com.sample.sunshare.service.ReadingReviewService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class Phase2EnergyManagementTest {

    @Mock private UserDAO userDAO;
    @Mock private EnergyReadingDAO energyReadingDAO;
    @Mock private ReadingReviewDAO readingReviewDAO;
    @Mock private NotificationDAO notificationDAO;
    @Mock private EnergyOfferDAO energyOfferDAO;
    @Mock private EnergyRequestDAO energyRequestDAO;
    @Mock private EnergyAllocationDAO energyAllocationDAO;

    @InjectMocks private EnergyReadingService energyReadingService;
    @InjectMocks private ReadingReviewService readingReviewService;
    @InjectMocks private EnergyOfferService energyOfferService;
    @InjectMocks private EnergyRequestService energyRequestService;
    @InjectMocks private EnergyAllocationService energyAllocationService;

    private AuthTokenService authTokenService;
    private MockMvc mockMvc;
    private User prosumer;
    private User member;
    private User coordinator;

    @BeforeEach
    void setUp() {
        authTokenService = new AuthTokenService("phase2-test-hmac-secret");

        EnergyOfferController offerController = new EnergyOfferController();
        ReflectionTestUtils.setField(offerController, "energyOfferService", energyOfferService);
        EnergyRequestController requestController = new EnergyRequestController();
        ReflectionTestUtils.setField(requestController, "energyRequestService", energyRequestService);
        EnergyAllocationController allocationController = new EnergyAllocationController();
        ReflectionTestUtils.setField(allocationController, "energyAllocationService", energyAllocationService);

        AuthInterceptor interceptor = new AuthInterceptor();
        ReflectionTestUtils.setField(interceptor, "authTokenService", authTokenService);
        ReflectionTestUtils.setField(interceptor, "userDAO", userDAO);

        mockMvc = MockMvcBuilders
                .standaloneSetup(offerController, requestController, allocationController)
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

        member = new User();
        member.setUserId(3L);
        member.setRole("MEMBER");
        member.setAccountStatus("ACTIVE");
    }

    @Test
    void rejectsNegativeGridExportAndDuplicateMemberMeterReading() {
        EnergyReading negativeExport = new EnergyReading();
        negativeExport.setUserId(2L);
        negativeExport.setCommunityId(1L);
        negativeExport.setInstallationId(1L);
        negativeExport.setReadingSource("INSTALLATION");
        negativeExport.setPeriodStart(LocalDate.of(2026, 11, 1));
        negativeExport.setPeriodEnd(LocalDate.of(2026, 11, 30));
        negativeExport.setGenerationKwh(new BigDecimal("100"));
        negativeExport.setConsumptionKwh(new BigDecimal("50"));
        negativeExport.setGridExportKwh(new BigDecimal("-5"));

        assertThrows(IllegalArgumentException.class, () -> energyReadingService.addReading(negativeExport));

        EnergyReading dupMember = new EnergyReading();
        dupMember.setUserId(3L);
        dupMember.setCommunityId(1L);
        dupMember.setReadingSource("MEMBER_METER");
        dupMember.setPeriodStart(LocalDate.of(2026, 11, 1));
        dupMember.setPeriodEnd(LocalDate.of(2026, 11, 30));
        dupMember.setGenerationKwh(BigDecimal.ZERO);
        dupMember.setConsumptionKwh(new BigDecimal("200"));

        when(energyReadingDAO.existsMemberMeterReading(3L, dupMember.getPeriodStart(), dupMember.getPeriodEnd()))
                .thenReturn(true);

        assertThrows(DuplicateKeyException.class, () -> energyReadingService.addReading(dupMember));
    }

    @Test
    void readingReviewCreatesNotificationOnApproval() {
        ReadingReview review = new ReadingReview();
        review.setReadingId(5L);
        review.setCoordinatorId(1L);
        review.setReviewStatus("APPROVED");
        review.setReviewComments("Verified");

        EnergyReading reading = new EnergyReading();
        reading.setReadingId(5L);
        reading.setUserId(2L);
        reading.setPeriodStart(LocalDate.of(2026, 11, 1));
        reading.setPeriodEnd(LocalDate.of(2026, 11, 30));

        when(readingReviewDAO.addReview(review)).thenReturn(1);
        when(energyReadingDAO.approveReading(5L)).thenReturn(1);
        when(energyReadingDAO.getReadingById(5L)).thenReturn(reading);

        int result = readingReviewService.addReview(review);
        assertEquals(1, result);
        verify(notificationDAO).addNotification(any(Notification.class));
    }

    @Test
    void offerCreationValidatesRemainingExportAndRoleAuthorization() throws Exception {
        EnergyOffer offer = new EnergyOffer();
        offer.setUserId(2L);
        offer.setInstallationId(1L);
        offer.setCommunityId(1L);
        offer.setReadingId(6L);
        offer.setOfferedKwh(new BigDecimal("80"));
        offer.setPricePerKwh(new BigDecimal("4.50"));
        offer.setAvailableFrom(Date.valueOf("2026-12-01"));
        offer.setAvailableUntil(Date.valueOf("2026-12-31"));

        when(energyOfferDAO.getVerifiedExportKwh(6L, 2L, 1L, 1L)).thenReturn(new BigDecimal("100"));
        when(energyOfferDAO.getTotalOfferedKwhByReading(6L)).thenReturn(new BigDecimal("50"));

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class, () -> energyOfferService.createOffer(offer));
        assertTrue(ex.getMessage().contains("Insufficient energy"));

        String memberToken = authTokenService.issueToken(member);
        when(userDAO.getUserById(3L)).thenReturn(member);

        mockMvc.perform(post("/api/offers")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"installationId\":1,\"communityId\":1,\"readingId\":6,\"offeredKwh\":20}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/offers/user/2")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void requestCreationPreventsDuplicatesAndBlocksCrossUserReads() throws Exception {
        EnergyRequest req = new EnergyRequest();
        req.setUserId(3L);
        req.setCommunityId(1L);
        req.setRequestedKwh(new BigDecimal("50"));
        req.setRequestDate(Date.valueOf("2026-12-19"));

        when(energyRequestDAO.existsActiveRequest(3L, 1L, req.getRequestDate())).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> energyRequestService.createRequest(req));

        String prosumerToken = authTokenService.issueToken(prosumer);
        when(userDAO.getUserById(2L)).thenReturn(prosumer);

        mockMvc.perform(get("/api/requests/user/3")
                        .header("Authorization", "Bearer " + prosumerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void allocationEnforcesOfferAndRequestLimitsAndCoordinatorRole() throws Exception {
        EnergyOffer offer = new EnergyOffer();
        offer.setOfferId(1L);
        offer.setCommunityId(1L);
        offer.setOfferedKwh(new BigDecimal("50"));
        offer.setPricePerKwh(new BigDecimal("4.50"));
        offer.setStatus("AVAILABLE");

        EnergyRequest req = new EnergyRequest();
        req.setRequestId(1L);
        req.setCommunityId(1L);
        req.setRequestedKwh(new BigDecimal("100"));
        req.setPricePerKwh(new BigDecimal("5.00"));
        req.setStatus("APPROVED");

        EnergyAllocation overAllocation = new EnergyAllocation();
        overAllocation.setOfferId(1L);
        overAllocation.setRequestId(1L);
        overAllocation.setAllocatedKwh(new BigDecimal("60"));

        when(energyAllocationDAO.getOfferForUpdate(1L)).thenReturn(offer);
        when(energyAllocationDAO.getRequestForUpdate(1L)).thenReturn(req);
        when(energyAllocationDAO.getTotalAllocatedByOffer(1L)).thenReturn(BigDecimal.ZERO);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class, () -> energyAllocationService.createAllocation(overAllocation));
        assertTrue(ex.getMessage().contains("Insufficient energy available in offer"));

        String prosumerToken = authTokenService.issueToken(prosumer);
        when(userDAO.getUserById(2L)).thenReturn(prosumer);

        mockMvc.perform(post("/api/allocations")
                        .header("Authorization", "Bearer " + prosumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"offerId\":1,\"requestId\":1,\"allocatedKwh\":25}"))
                .andExpect(status().isForbidden());

        String coordToken = authTokenService.issueToken(coordinator);
        when(userDAO.getUserById(1L)).thenReturn(coordinator);
        when(energyAllocationDAO.getTotalAllocatedByRequest(1L)).thenReturn(BigDecimal.ZERO);
        when(energyAllocationDAO.addAllocation(any())).thenReturn(1);

        mockMvc.perform(post("/api/allocations")
                        .header("Authorization", "Bearer " + coordToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"offerId\":1,\"requestId\":1,\"allocatedKwh\":25}"))
                .andExpect(status().isOk());
    }
}
