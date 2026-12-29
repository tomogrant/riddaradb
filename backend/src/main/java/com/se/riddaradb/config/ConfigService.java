package com.se.riddaradb.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class ConfigService {

    @Value("${app.site-locked:true}")
    private Boolean siteLocked;

    @Value("${cloudflare.turnstile.public-key}")
    private String turnstileKey;

    public Config getConfig(){
        Config config = new Config();

        config.setSiteLocked(siteLocked);
        config.setTurnstileKey(turnstileKey);

        return config;
    }
}
