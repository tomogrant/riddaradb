package com.se.riddaradb.auth.security.limiting;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public class LoginLimitFilter extends OncePerRequestFilter {

    private final LoginLimitService loginLimitService;

    public LoginLimitFilter(LoginLimitService loginLimitService){
        this.loginLimitService = loginLimitService;
    }

    @Override
    //Do not filter other endpoints than /auth/login and only filter POST requests
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getServletPath().equals("/auth/login")
                || !"POST".equalsIgnoreCase(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) throws ServletException, IOException {
        String username = request.getParameter("username");

        if (username != null && loginLimitService.isBlocked(username)) {

            response.sendError(429, "Too many failed login attempts");
            return;
        }

        filterChain.doFilter(request, response);
    }
}
