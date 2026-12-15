package com.se.riddaradb.saga;

public class SagaTitleDto {
    private Integer id;
    private String title;
    private String translatedTitle;
    private Boolean published;

    public SagaTitleDto(Integer id, String title, String translatedTitle, Boolean published) {
        this.id = id;
        this.title = title;
        this.translatedTitle = translatedTitle;
        this.published = published;
    }

    public Integer getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getTranslatedTitle() {
        return translatedTitle;
    }

    public void setTranslatedTitle(String translatedTitle) {
        this.translatedTitle = translatedTitle;
    }

    public Boolean getPublished() {
        return published;
    }

    public void setPublished(Boolean published) {
        this.published = published;
    }
}
