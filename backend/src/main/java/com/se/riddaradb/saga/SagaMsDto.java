package com.se.riddaradb.saga;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class SagaMsDto {
    private Integer msId;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String shelfmark;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotNull
    private String date;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotNull
    private String folioNumber;

    @Size(max = 30, message = "Field exceeds 30 characters")
    @NotNull
    private String note;

    public SagaMsDto(){}

    public SagaMsDto(Integer msId, String shelfmark, String date, String folioNumber, String note) {
        this.msId = msId;
        this.shelfmark = shelfmark;
        this.date = date;
        this.folioNumber = folioNumber;
        this.note = note;
    }

    public SagaMsDto(Integer msId) {
        this.msId = msId;
    }

    public Integer getMsId() {
        return msId;
    }

    public void setMsId(Integer msId) {
        this.msId = msId;
    }

    public String getShelfmark() {
        return shelfmark;
    }

    public void setShelfmark(String shelfmark) {
        this.shelfmark = shelfmark;
    }

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public String getFolioNumber() {
        return folioNumber;
    }

    public void setFolioNumber(String folioNumber) {
        this.folioNumber = folioNumber;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }
}
