package com.se.riddaradb.config;

public class Config {

    public Config(){}

    public Config(Boolean siteLocked, String turnstileKey) {
        this.siteLocked = siteLocked;
        this.turnstileKey = turnstileKey;
    }

    private Boolean siteLocked;
    private String turnstileKey;

    public Boolean isSiteLocked() {
        return siteLocked;
    }

    public void setSiteLocked(Boolean siteLocked) {
        this.siteLocked = siteLocked;
    }

    public String getTurnstileKey() {
        return turnstileKey;
    }

    public void setTurnstileKey(String turnstileKey) {
        this.turnstileKey = turnstileKey;
    }
}
