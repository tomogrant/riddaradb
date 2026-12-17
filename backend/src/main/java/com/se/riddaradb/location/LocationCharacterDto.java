package com.se.riddaradb.location;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class LocationCharacterDto {

    private Integer characterId;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotNull
    private String characterName;

    @NotNull
    private Boolean significantAssociation;

    public LocationCharacterDto(){}

    public LocationCharacterDto(Integer characterId, String characterName, Boolean significantAssociation) {
        this.characterId = characterId;
        this.characterName = characterName;
        this.significantAssociation = significantAssociation;
    }

    public Integer getCharacterId() {
        return characterId;
    }

    public void setCharacterId(Integer characterId) {
        this.characterId = characterId;
    }

    public String getCharacterName() {
        return characterName;
    }

    public void setCharacterName(String characterName) {
        this.characterName = characterName;
    }

    public Boolean getSignificantAssociation() {
        return significantAssociation;
    }

    public void setSignificantAssociation(Boolean significantAssociation) {
        this.significantAssociation = significantAssociation;
    }
}
