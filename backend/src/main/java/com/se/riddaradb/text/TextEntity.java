package com.se.riddaradb.text;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;

@Entity
@Table(name = "text")
public class TextEntity {

    public TextEntity(){}

    public TextEntity(Integer id, String homeText, String aboutText){
        this.id = id;
        this.homeText = homeText;
        this.aboutText = aboutText;
    }

    @Id
    private Integer id = 1;

    @NotNull
    @Column(columnDefinition = "TEXT")
    private String homeText = "";

    @NotNull
    @Column(columnDefinition = "TEXT")
    private String aboutText = "";

    public Integer getId(){
        return id;
    }

    public String getHomeText() {
        return homeText;
    }

    public void setHomeText(String homeText) {
        this.homeText = homeText;
    }

    public String getAboutText() {
        return aboutText;
    }

    public void setAboutText(String aboutText) {
        this.aboutText = aboutText;
    }
}
