package com.se.riddaradb.motif;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class MotifSagaVersionDto {
    @NotNull
    private Integer sagaVersionId;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotNull
    private String pageChapterNumber;

    @NotNull
    private Boolean inBoberg;

    public MotifSagaVersionDto(Integer sagaVersionId, String pageChapterNumber, Boolean inBoberg) {
        this.sagaVersionId = sagaVersionId;
        this.pageChapterNumber = pageChapterNumber;
        this.inBoberg = inBoberg;
    }

    public Integer getSagaVersionId() {
        return sagaVersionId;
    }

    public void setSagaVersionId(Integer sagaVersionId) {
        this.sagaVersionId = sagaVersionId;
    }

    public String getPageChapterNumber() {
        return pageChapterNumber;
    }

    public void setPageChapterNumber(String pageChapterNumber) {
        this.pageChapterNumber = pageChapterNumber;
    }

    public Boolean getInBoberg() {
        return inBoberg;
    }

    public void setInBoberg(Boolean inBoberg) {
        this.inBoberg = inBoberg;
    }
}
