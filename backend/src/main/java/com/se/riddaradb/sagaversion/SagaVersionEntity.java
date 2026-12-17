package com.se.riddaradb.sagaversion;

import com.se.riddaradb.character.CharacterEntity;
import com.se.riddaradb.global.TextNormaliser;
import com.se.riddaradb.location.LocationEntity;
import com.se.riddaradb.motif.MotifEntity;
import com.se.riddaradb.saga.SagaEntity;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

@Entity
@Table(name = "sagaversion")
public class SagaVersionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @NotBlank
    private String title;

    @Column(length = 15)
    @NotBlank
    private String abbreviation;

    @NotNull
    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @NotNull
    private SagaDate date;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name="sagaId", nullable = false)
    private SagaEntity sagaEntity;

    @OneToMany(mappedBy = "sagaVersionEntity", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<SagaVersionMotifEntity> sagaVersionMotifEntities = new HashSet<>();

    @ManyToMany()
    @JoinTable(name = "sagaversion_character",
            joinColumns = @JoinColumn(name = "sagaversion_id"),
            inverseJoinColumns = @JoinColumn(name = "character_id"))
    private Set<CharacterEntity> characterEntities = new HashSet<>();

    @ManyToMany()
    @JoinTable(name = "sagaversion_location",
            joinColumns = @JoinColumn(name = "sagaversion_id"),
            inverseJoinColumns = @JoinColumn(name = "location_id"))
    private Set<LocationEntity> locationEntities = new HashSet<>();

    //Normalised fields for motif lookup
    private String titleNormalised;
    private String abbreviationNormalised;

    public SagaVersionEntity() {
    }

    public SagaVersionEntity(Integer id, String title, String abbreviation, String description, SagaDate date) {
        this.id = id;
        this.title = title;
        this.abbreviation = abbreviation;
        this.description = description;
        this.date = date;
    }

    @PrePersist
    @PreUpdate
    private void normaliseFields(){
        titleNormalised = TextNormaliser.normalise(title);
        abbreviationNormalised = TextNormaliser.normalise(abbreviation);
    }

    public void detachAllEntities(){
        for (SagaVersionMotifEntity sagaVersionMotifEntity : new HashSet<>(sagaVersionMotifEntities)){
            removeMotif(sagaVersionMotifEntity.getMotifEntity());
        }

        for (LocationEntity locationEntity : new HashSet<>(locationEntities)){
            removeLocation(locationEntity);
        }

        for (CharacterEntity characterEntity : new HashSet<>(characterEntities)){
            removeCharacter(characterEntity);
        }
    }

    public void addMotif(MotifEntity motifEntity, String pageChapterNumber, Boolean inBoberg){
        SagaVersionMotifEntity sagaVersionMotifEntity = new SagaVersionMotifEntity(this, motifEntity, pageChapterNumber, inBoberg);

        getSagaVersionMotifEntities().add(sagaVersionMotifEntity);
        motifEntity.getSagaVersionMotifEntities().add(sagaVersionMotifEntity);
    }

    public void removeMotif(MotifEntity motifEntity){
        getSagaVersionMotifEntities().removeIf(sagaMotif -> Objects.equals(sagaMotif.getMotifEntity().getId(), motifEntity.getId()));
        motifEntity.getSagaVersionMotifEntities().removeIf(sagaMotif -> Objects.equals(sagaMotif.getSagaVersionEntity().getId(), getId()));
    }

    public void addLocation(LocationEntity locationEntity){
        locationEntities.add(locationEntity);
        locationEntity.getSagaVersionEntities().add(this);
    }

    public void removeLocation(LocationEntity locationEntity){
        getLocationEntities().remove(locationEntity);
        locationEntity.getSagaVersionEntities().remove(this);
    }

    public void addCharacter(CharacterEntity characterEntity){
        characterEntities.add(characterEntity);
        characterEntity.getSagaVersionEntities().add(this);
    }

    public void removeCharacter(CharacterEntity characterEntity){
        getCharacterEntities().remove(characterEntity);
        characterEntity.getSagaVersionEntities().remove(this);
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

    public String getAbbreviation() {
        return abbreviation;
    }

    public void setAbbreviation(String abbreviation) {
        this.abbreviation = abbreviation;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public SagaDate getDate() {
        return date;
    }

    public void setDate(SagaDate sagaDate) {
        this.date = sagaDate;
    }

    public SagaEntity getSagaEntity() {
        return sagaEntity;
    }

    public void setSagaEntity(SagaEntity sagaEntity) {
        this.sagaEntity = sagaEntity;
    }

    public Set<SagaVersionMotifEntity> getSagaVersionMotifEntities() {
        return sagaVersionMotifEntities;
    }

    public void setSagaVersionMotifEntities(Set<SagaVersionMotifEntity> sagaVersionMotifEntities) {
        this.sagaVersionMotifEntities = sagaVersionMotifEntities;
    }

    public Set<CharacterEntity> getCharacterEntities() {
        return characterEntities;
    }

    public void setCharacterEntities(Set<CharacterEntity> characterEntities) {
        this.characterEntities = characterEntities;
    }

    public Set<LocationEntity> getLocationEntities() {
        return locationEntities;
    }

    public void setLocationEntities(Set<LocationEntity> locationEntities) {
        this.locationEntities = locationEntities;
    }

    public String getTitleNormalised() {
        return titleNormalised;
    }

    public String getAbbreviationNormalised() {
        return abbreviationNormalised;
    }
}
