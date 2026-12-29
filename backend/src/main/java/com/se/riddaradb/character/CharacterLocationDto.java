package com.se.riddaradb.character;

import jakarta.validation.constraints.NotNull;

public class CharacterLocationDto {

    Integer locationId;

    @NotNull
    Boolean significantAssociation;

    public CharacterLocationDto(){}

    public CharacterLocationDto(Integer locationId, Boolean significantAssociation) {
        this.locationId = locationId;
        this.significantAssociation = significantAssociation;
    }


        public Integer getLocationId() {
        return locationId;
    }

    public void setLocationId(Integer locationId) {
        this.locationId = locationId;
    }

    public Boolean getSignificantAssociation() {
        return significantAssociation;
    }

    public void setSignificantAssociation(Boolean significantAssociation) {
        this.significantAssociation = significantAssociation;
    }
}
