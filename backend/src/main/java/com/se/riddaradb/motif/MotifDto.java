package com.se.riddaradb.motif;

import com.se.riddaradb.sagaversion.SagaVersionMotifDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.HashSet;
import java.util.Set;

public class MotifDto {

    private Integer id;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String motifCode;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String motifName;

    @Size(max = 5000, message = "Field exceeds 5000 characters")
    @NotNull
    private String description;

    private Integer parentId;

    private Integer childCount;

    @Valid
    private Set<MotifSagaVersionDto> motifSagas = new HashSet<>();

    public MotifDto(Integer id, String motifCode, String motifName, String description, Integer childCount) {
        this.id = id;
        this.motifCode = motifCode;
        this.motifName = motifName;
        this.description = description;
        this.parentId = null;
        this.childCount = childCount;
        Set<SagaVersionMotifDto> sagaMotifs = new HashSet<>();
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }


    public String getMotifCode() {
        return motifCode;
    }

    public void setMotifCode(String motifCode) {
        this.motifCode = motifCode;
    }

    public String getMotifName() {
        return motifName;
    }

    public void setMotifName(String motifName) {
        this.motifName = motifName;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Integer getParentId() {
        return parentId;
    }

    public void setParentId(Integer parentId) {
        this.parentId = parentId;
    }

    public Integer getChildCount() {
        return childCount;
    }

    public void setChildCount(Integer childCount) {
        this.childCount = childCount;
    }

    public Set<MotifSagaVersionDto> getMotifSagas() {
        return motifSagas;
    }

    public void setMotifSagas(Set<MotifSagaVersionDto> motifSagas) {
        this.motifSagas = motifSagas;
    }
}
