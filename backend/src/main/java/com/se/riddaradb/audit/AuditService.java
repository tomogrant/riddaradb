package com.se.riddaradb.audit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class AuditService {

    private static final Logger auditLog = LoggerFactory.getLogger("AUDIT");

    public void logCrudEvent(Action action, String entity, String identifier, Integer id){

        String username = getCurrentUsername();

        auditLog.info("USER: {} | ACTION: {} | ENTITY: {} | ID: {} | IDENTIFIER: {}",
                username, action, entity, id, identifier);

    }

    private String getCurrentUsername(){
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication != null  && authentication.isAuthenticated()){
            return authentication.getName();
        }

        return "SYSTEM";
    }
}
