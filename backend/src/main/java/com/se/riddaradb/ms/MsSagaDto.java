package com.se.riddaradb.ms;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class MsSagaDto {

    @NotNull
    private Integer sagaId;

    @NotNull
    @Size(max = 255, message = "Field exceeds 255 characters")
    private String folioNumber;

    @NotNull
    @Size(max = 30, message = "Field exceeds 30 characters")
    private String note;

    public MsSagaDto(Integer sagaId, String folioNumber, String note) {
        this.sagaId = sagaId;
        this.folioNumber = folioNumber;
        this.note = note;
    }

    public Integer getSagaId() {
        return sagaId;
    }

    public void setSagaId(Integer sagaId) {
        this.sagaId = sagaId;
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
