package com.sample.sunshare.security;

import com.sample.sunshare.dao.UserDAO;
import com.sample.sunshare.model.User;
import com.sample.sunshare.service.AuthTokenService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Validates Authorization Bearer tokens on all protected /api/** endpoints
 * using AuthTokenService and verifies the user is ACTIVE in MySQL.
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    @Autowired
    private AuthTokenService authTokenService;

    @Autowired
    private UserDAO userDAO;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        String path = request.getRequestURI();
        if (path != null && (path.equals("/api/auth/login") || path.equals("/api/auth/register"))) {
            return true;
        }

        // Public community listing needed on the registration page before login
        if ("GET".equalsIgnoreCase(request.getMethod()) && "/api/communities".equals(path)) {
            return true;
        }

        String authHeader = request.getHeader("Authorization");
        long userId;
        try {
            userId = authTokenService.verifyAndExtractUserId(authHeader);
        } catch (SecurityException ex) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write(ex.getMessage());
            return false;
        }

        User user = userDAO.getUserById(userId);
        if (user == null || !"ACTIVE".equalsIgnoreCase(user.getAccountStatus())) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("text/plain;charset=UTF-8");
            response.getWriter().write("User account is missing or INACTIVE.");
            return false;
        }

        AuthenticatedUser authUser = new AuthenticatedUser(user.getUserId(), user.getRole());
        AuthContextHolder.set(authUser);
        request.setAttribute("authenticatedUser", authUser);
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {
        AuthContextHolder.clear();
    }
}
