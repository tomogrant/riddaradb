package com.se.riddaradb.auth.security.turnstile;

import com.se.riddaradb.exceptions.TurnstileException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.jspecify.annotations.NonNull;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public class TurnstileFilter extends OncePerRequestFilter {

    private final TurnstileService turnstileService;

    public TurnstileFilter(TurnstileService turnstileService){
        this.turnstileService = turnstileService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, @NonNull HttpServletResponse response, @NonNull FilterChain filterChain) throws ServletException, IOException {

        //Protects against a NullPointerException on .equals()
        if ("POST".equals(request.getMethod()) && "/auth/login".equals(request.getServletPath())){

            String token = request.getParameter("cf-turnstile-response");

            try {

                if (token == null || !turnstileService.tokenValid(token)) {
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Turnstile token is invalid");
                }
            }
            catch(TurnstileException e){
                response.sendError(HttpServletResponse.SC_SERVICE_UNAVAILABLE, "Turnstile unavailable");
            }
        }

        filterChain.doFilter(request, response);
    }
}
