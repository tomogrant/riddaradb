package com.se.riddaradb.auth.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class UserDto {

    private Integer id;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String username;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @Email
    @NotBlank
    private String email;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String firstName;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String lastNames;

    @Size(max = 255, message = "Field exceeds 255 characters")
    private String password;

    public UserDto() {
    }

    public UserDto(Integer id, String username, String email, String firstName, String lastNames, String password) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.firstName = firstName;
        this.lastNames = lastNames;
        this.password = password;
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getFirstName() {
        return firstName;
    }

    public void setFirstName(String firstName) {
        this.firstName = firstName;
    }

    public String getLastNames() {
        return lastNames;
    }

    public void setLastNames(String lastNames) {
        this.lastNames = lastNames;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
}
