package com.se.riddaradb.saga;

import com.se.riddaradb.sagaversion.SagaVersionRequestDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.HashSet;
import java.util.Set;

public class SagaRequestDto {

    private Integer id;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String title;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String translatedTitle;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String pageAuthor;

    @Size(max = 100000, message = "Field exceeds 100,000 characters")
    @NotNull
    private String description;

    @NotNull
    private Boolean translated;

    @NotNull
    private Boolean published;

    @Valid
    @NotEmpty
    private Set<SagaVersionRequestDto> sagaVersions = new HashSet<>();

    private Set<Integer> bibIds = new HashSet<>();

    @Valid
    private Set<SagaMsDto> sagaMsDtos = new HashSet<>();

    public SagaRequestDto(
            Integer id,
            String title,
            String translatedTitle,
            String pageAuthor,
            String description,
            Boolean translated,
            Boolean published) {
        this.id = id;
        this.title = title;
        this.translatedTitle = translatedTitle;
        this.pageAuthor = pageAuthor;
        this.description = description;
        this.translated = translated;
        this.published = published;
    }

    public SagaRequestDto() {

    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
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

    public String getPageAuthor() {
        return pageAuthor;
    }

    public void setPageAuthor(String pageAuthor) {
        this.pageAuthor = pageAuthor;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Boolean getTranslated() {
        return translated;
    }

    public void setTranslated(Boolean translated) {
        this.translated = translated;
    }

    public Boolean getPublished() {
        return published;
    }

    public void setPublished(Boolean published) {
        this.published = published;
    }

    public Set<SagaVersionRequestDto> getSagaVersions() {
        return sagaVersions;
    }

    public void setSagaVersions(Set<SagaVersionRequestDto> sagaVersions) {
        this.sagaVersions = sagaVersions;
    }

    public Set<Integer> getBibIds() {
        return bibIds;
    }

    public void setBibIds(Set<Integer> bibIds) {
        this.bibIds = bibIds;
    }

    public Set<SagaMsDto> getSagaMsDtos() {
        return sagaMsDtos;
    }

    public void setSagaMsDtos(Set<SagaMsDto> sagaMsDtos) {
        this.sagaMsDtos = sagaMsDtos;
    }
}
