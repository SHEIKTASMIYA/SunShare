package com.sample.sunshare.controller;

import com.sample.sunshare.config.GlobalExceptionHandler;
import com.sample.sunshare.dao.UserDAO;
import com.sample.sunshare.dto.UserAdminDTO;
import com.sample.sunshare.dto.UserDirectoryDTO;
import com.sample.sunshare.dto.UserProfileDTO;
import com.sample.sunshare.model.User;
import com.sample.sunshare.security.AuthInterceptor;
import com.sample.sunshare.service.AuthTokenService;
import com.sample.sunshare.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@ExtendWith(MockitoExtension.class)
class UserControllerPrivacyTest {

    @Mock
    private UserDAO userDAO;
    @Mock
    private UserService userService;

    @InjectMocks
    private UserController userController;

    private AuthTokenService authTokenService;
    private MockMvc mockMvc;

    private User coordinator;
    private User prosumer;
    private User member;

    @BeforeEach
    void setUp() {
        authTokenService = new AuthTokenService("privacy-test-hmac-secret-key");
        AuthInterceptor authInterceptor = new AuthInterceptor();
        ReflectionTestUtils.setField(authInterceptor, "authTokenService", authTokenService);
        ReflectionTestUtils.setField(authInterceptor, "userDAO", userDAO);

        mockMvc = MockMvcBuilders
                .standaloneSetup(userController)
                .addInterceptors(authInterceptor)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        coordinator = new User();
        coordinator.setUserId(1L);
        coordinator.setFullName("Admin Coordinator");
        coordinator.setEmail("admin@sunshare.test");
        coordinator.setPhoneNumber("9000000001");
        coordinator.setRole("COORDINATOR");
        coordinator.setAccountStatus("ACTIVE");

        prosumer = new User();
        prosumer.setUserId(2L);
        prosumer.setFullName("Arjun Prosumer");
        prosumer.setEmail("arjun@sunshare.test");
        prosumer.setPhoneNumber("9000000002");
        prosumer.setRole("PROSUMER");
        prosumer.setAccountStatus("ACTIVE");

        member = new User();
        member.setUserId(3L);
        member.setFullName("Priya Member");
        member.setEmail("priya@sunshare.test");
        member.setPhoneNumber("9000000003");
        member.setRole("MEMBER");
        member.setAccountStatus("ACTIVE");
    }

    @Test
    void memberRequestingAdminDirectoryReturns403() throws Exception {
        String token = authTokenService.issueToken(member);
        when(userDAO.getUserById(3L)).thenReturn(member);

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void prosumerRequestingAdminDirectoryReturns403() throws Exception {
        String token = authTokenService.issueToken(prosumer);
        when(userDAO.getUserById(2L)).thenReturn(prosumer);

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void coordinatorRequestingAdminDirectoryReturns200WithoutSecrets() throws Exception {
        String token = authTokenService.issueToken(coordinator);
        when(userDAO.getUserById(1L)).thenReturn(coordinator);
        when(userService.getAllAdminUsers()).thenReturn(List.of(
                UserAdminDTO.fromUser(coordinator),
                UserAdminDTO.fromUser(prosumer)
        ));

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("admin@sunshare.test"))
                .andExpect(jsonPath("$[0].passwordHash").doesNotExist())
                .andExpect(jsonPath("$[0].authToken").doesNotExist());
    }

    @Test
    void memberRequestingMinimalDirectoryReturnsOnlyIdAndDisplayName() throws Exception {
        String token = authTokenService.issueToken(member);
        when(userDAO.getUserById(3L)).thenReturn(member);
        when(userService.getUserDirectory()).thenReturn(List.of(
                new UserDirectoryDTO(2L, "Arjun Prosumer"),
                new UserDirectoryDTO(3L, "Priya Member")
        ));

        mockMvc.perform(get("/api/users/directory")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].userId").value(2))
                .andExpect(jsonPath("$[0].displayName").value("Arjun Prosumer"))
                .andExpect(jsonPath("$[0].email").doesNotExist())
                .andExpect(jsonPath("$[0].phoneNumber").doesNotExist())
                .andExpect(jsonPath("$[0].role").doesNotExist())
                .andExpect(jsonPath("$[0].accountStatus").doesNotExist())
                .andExpect(jsonPath("$[0].passwordHash").doesNotExist())
                .andExpect(jsonPath("$[0].authToken").doesNotExist());
    }

    @Test
    void userRetrievingOwnProfileReturns200WithoutSecrets() throws Exception {
        String token = authTokenService.issueToken(prosumer);
        when(userDAO.getUserById(2L)).thenReturn(prosumer);
        when(userService.getProfileById(2L)).thenReturn(UserProfileDTO.fromUser(prosumer));

        mockMvc.perform(get("/api/users/2")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").value(2))
                .andExpect(jsonPath("$.email").value("arjun@sunshare.test"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.authToken").doesNotExist());
    }

    @Test
    void userRetrievingAnotherUsersPrivateProfileReturns403() throws Exception {
        String token = authTokenService.issueToken(member);
        when(userDAO.getUserById(3L)).thenReturn(member);

        mockMvc.perform(get("/api/users/2")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }
}
