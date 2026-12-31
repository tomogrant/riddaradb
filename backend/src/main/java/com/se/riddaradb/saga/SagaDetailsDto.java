package com.se.riddaradb.saga;

import com.se.riddaradb.sagaversion.SagaDate;

public class SagaDetailsDto {
    private Integer id;
    private String title;
    private String translatedTitle;
    private SagaDate earliestMsDate;
    private Boolean published;

    public SagaDetailsDto(Integer id, String title, String translatedTitle, SagaDate earliestMsDate, Boolean published) {
        this.id = id;
        this.title = title;
        this.translatedTitle = translatedTitle;
        this.earliestMsDate = earliestMsDate;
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

    public SagaDate getEarliestMsDate() {
        return earliestMsDate;
    }

    public void setEarliestMsDate(SagaDate earliestMsDate) {
        this.earliestMsDate = earliestMsDate;
    }

    public Boolean getPublished() {
        return published;
    }

    public void setPublished(Boolean published) {
        this.published = published;
    }
}
