package com.se.riddaradb.ms;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.HashSet;
import java.util.Set;

public class MsDto {

    private Integer id;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotNull
    private String name;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String shelfmark;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String date;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotNull
    private String entryLink;

    @Size(max = 50000, message = "Field exceeds 50000 characters")
    @NotNull
    private String description;

    private Set<@Valid MsSagaDto> msSagaDtos = new HashSet<>();

    @NotNull
    private Integer msRepositoryId;

    protected MsDto(){
    }

    public MsDto(Integer id,
                 String name,
                 String shelfmark,
                 String date,
                 String entryLink,
                 String description) {
        this.id = id;
        this.name = name;
        this.shelfmark = shelfmark;
        this.date = date;
        this.entryLink = entryLink;
        this.description = description;
    }

    public Integer getId() {
        return id;
    }

    public void setId(Integer id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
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

    public String getEntryLink() {
        return entryLink;
    }

    public void setEntryLink(String entryLink) {
        this.entryLink = entryLink;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Set<MsSagaDto> getMsSagaDtos() {
        return msSagaDtos;
    }

    public void setMsSagaDtos(Set<MsSagaDto> msSagaDtos) {
        this.msSagaDtos = msSagaDtos;
    }

    public Integer getMsRepositoryId() {
        return msRepositoryId;
    }

    public void setMsRepositoryId(Integer msRepositoryId) {
        this.msRepositoryId = msRepositoryId;
    }
}
