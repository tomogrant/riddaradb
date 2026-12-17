package com.se.riddaradb.character;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.HashSet;
import java.util.Set;

public class CharacterDto {

    private Integer id;

    @Size(max = 255, message = "Field exceeds 255 characters")
    @NotBlank
    private String name;

    @NotNull
    private Species species;

    @NotNull
    private Sex sex;

    @Size(max = 10000, message = "Field exceeds 10000 characters")
    @NotNull
    private String notes;

    @Valid
    private Set<CharacterLocationDto> characterLocationDtos;

    private Set<Integer> sagaVersionIds;

    public CharacterDto(Integer id, String name, Species species, Sex sex, String notes) {
        this.id = id;
        this.name = name;
        this.species = species;
        this.sex = sex;
        this.notes = notes;
        characterLocationDtos = new HashSet<>();
        sagaVersionIds = new HashSet<>();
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

    public Species getSpecies() {
        return species;
    }

    public void setSpecies(Species species) {
        this.species = species;
    }

    public Sex getSex() {
        return sex;
    }

    public void setSex(Sex sex) {
        this.sex = sex;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public Set<CharacterLocationDto> getCharacterLocationDtos() {
        return characterLocationDtos;
    }

    public void setCharacterLocationDtos(Set<CharacterLocationDto> characterLocationDtos) {
        this.characterLocationDtos = characterLocationDtos;
    }

    public Set<Integer> getSagaVersionIds() {
        return sagaVersionIds;
    }

    public void setSagaVersionIds(Set<Integer> sagaVersionIds) {
        this.sagaVersionIds = sagaVersionIds;
    }
}
