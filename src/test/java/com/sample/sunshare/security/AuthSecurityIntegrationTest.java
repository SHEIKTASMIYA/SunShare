package com.sample.sunshare.security;

import com.sample.sunshare.config.GlobalExceptionHandler;
import com.sample.sunshare.controller.AuthController;
import com.sample.sunshare.controller.InstallationController;
import com.sample.sunshare.controller.ReadingReviewController;
import com.sample.sunshare.dao.UserDAO;
import com.sample.sunshare.model.Installation;
import com.sample.sunshare.model.ReadingReview;
import com.sample.sunshare.model.User;
import com.sample.sunshare.service.AuthTokenService;
import com.sample.sunshare.service.InstallationService;
import com.sample.sunshare.service.ReadingReviewService;
import com.sample.sunshare.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class AuthSecurityIntegrationTest {

    @Mock
    private UserDAO userDAO;
    @Mock
    private UserService userService;
    @Mock
    private InstallationService installationService;
    @Mock
    private ReadingReviewService readingReviewService;

    @InjectMocks
    private AuthController authController;
    @InjectMocks
    private InstallationController installationController;
    @InjectMocks
    private ReadingReviewController readingReviewController;

    private AuthTokenService authTokenService;
    private MockMvc mockMvc;

    private User prosumer;
    private User member;
    private User coordinator;

    @BeforeEach
    void setUp() {
        authTokenService = new AuthTokenService("unit-test-hmac-secret-key");
        ReflectionTestUtils.setField(authController, "authTokenService", authTokenService);

        AuthInterceptor authInterceptor = new AuthInterceptor();
        ReflectionTestUtils.setField(authInterceptor, "authTokenService", authTokenService);
        ReflectionTestUtils.setField(authInterceptor, "userDAO", userDAO);

        mockMvc = MockMvcBuilders
                .standaloneSetup(authController, installationController, readingReviewController)
                .addInterceptors(authInterceptor)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        prosumer = new User();
        prosumer.setUserId(2L);
        prosumer.setFullName("Prosumer User");
        prosumer.setEmail("prosumer@sunshare.test");
        prosumer.setRole("PROSUMER");
        prosumer.setAccountStatus("ACTIVE");

        member = new User();
        member.setUserId(3L);
        member.setFullName("Member User");
        member.setEmail("member@sunshare.test");
        member.setRole("MEMBER");
        member.setAccountStatus("ACTIVE");

        coordinator = new User();
        coordinator.setUserId(1L);
        coordinator.setFullName("Coordinator User");
        coordinator.setEmail("coord@sunshare.test");
        coordinator.setRole("COORDINATOR");
        coordinator.setAccountStatus("ACTIVE");
    }

    @Test
    void loginWithValidCredentialsReturns200AndToken() throws Exception {
        when(userService.authenticate("prosumer@sunshare.test", "Secret123")).thenReturn(prosumer);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"prosumer@sunshare.test\",\"password\":\"Secret123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(2))
                .andExpect(jsonPath("$.role").value("PROSUMER"))
                .andExpect(jsonPath("$.authToken").isNotEmpty());
    }

    @Test
    void loginWithIncorrectCredentialsReturns401() throws Exception {
        when(userService.authenticate("prosumer@sunshare.test", "WrongPass")).thenReturn(null);

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"prosumer@sunshare.test\",\"password\":\"WrongPass\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpointWithoutTokenReturns401() throws Exception {
        mockMvc.perform(get("/api/installations/1"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpointWithInvalidTokenReturns401() throws Exception {
        mockMvc.perform(get("/api/installations/1")
                        .header("Authorization", "Bearer invalid.token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpointWithExpiredTokenReturns401() throws Exception {
        long expiredTime = Instant.now().getEpochSecond() - 90000L; // > 24h ago
        String expiredToken = authTokenService.issueTokenAt(prosumer, expiredTime);

        mockMvc.perform(get("/api/installations/1")
                        .header("Authorization", "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void prosumerAccessingOwnInstallationReturns200() throws Exception {
        String token = authTokenService.issueToken(prosumer);
        when(userDAO.getUserById(2L)).thenReturn(prosumer);

        Installation ownInst = new Installation();
        ownInst.setInstallationId(10L);
        ownInst.setUserId(2L);
        ownInst.setInstallationName("My Solar");
        when(installationService.getInstallationById(10L)).thenReturn(ownInst);

        mockMvc.perform(get("/api/installations/10")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.installationName").value("My Solar"));
    }

    @Test
    void prosumerModifyingAnotherUsersInstallationReturns403() throws Exception {
        String token = authTokenService.issueToken(prosumer);
        when(userDAO.getUserById(2L)).thenReturn(prosumer);

        Installation otherInst = new Installation();
        otherInst.setInstallationId(20L);
        otherInst.setUserId(99L);
        when(installationService.getInstallationById(20L)).thenReturn(otherInst);

        mockMvc.perform(put("/api/installations/20")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"installationName\":\"Hijacked\",\"capacityKw\":5.0,\"userId\":2,\"communityId\":1}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void memberAttemptingCoordinatorReviewReturns403() throws Exception {
        String token = authTokenService.issueToken(member);
        when(userDAO.getUserById(3L)).thenReturn(member);

        mockMvc.perform(post("/api/reading-reviews")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"readingId\":1,\"coordinatorId\":3,\"reviewStatus\":\"APPROVED\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void coordinatorApprovingReadingReturns200() throws Exception {
        String token = authTokenService.issueToken(coordinator);
        when(userDAO.getUserById(1L)).thenReturn(coordinator);
        when(readingReviewService.addReview(any(ReadingReview.class))).thenReturn(1);

        mockMvc.perform(post("/api/reading-reviews")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"readingId\":1,\"coordinatorId\":999,\"reviewStatus\":\"APPROVED\",\"reviewComments\":\"Verified\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void corsPreflightOptionsAllowedWithoutToken() throws Exception {
        AuthInterceptor interceptor = new AuthInterceptor();
        ReflectionTestUtils.setField(interceptor, "authTokenService", authTokenService);
        ReflectionTestUtils.setField(interceptor, "userDAO", userDAO);

        org.springframework.mock.web.MockHttpServletRequest req =
                new org.springframework.mock.web.MockHttpServletRequest("OPTIONS", "/api/installations/1");
        org.springframework.mock.web.MockHttpServletResponse resp =
                new org.springframework.mock.web.MockHttpServletResponse();

        boolean allowed = interceptor.preHandle(req, resp, new Object());
        org.junit.jupiter.api.Assertions.assertTrue(allowed);
        org.junit.jupiter.api.Assertions.assertEquals(200, resp.getStatus());
    }
}
