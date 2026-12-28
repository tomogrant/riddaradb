package com.se.riddaradb.character;

import com.se.riddaradb.audit.Action;
import com.se.riddaradb.audit.AuditService;
import com.se.riddaradb.exceptions.ResourceNotFoundException;
import com.se.riddaradb.location.*;
import com.se.riddaradb.sagaversion.SagaVersionEntity;
import com.se.riddaradb.sagaversion.SagaVersionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Transactional
@Service
public class CharacterService {

    final LocationRepository locationRepository;
    final SagaVersionRepository sagaVersionRepository;
    final CharacterRepository characterRepository;
    final CharacterMapper characterMapper;
    final LocationCharacterRepository locationCharacterRepository;
    final AuditService auditService;

    private final String ENTITY_NAME = "CHARACTER";

    public CharacterService(LocationRepository locationRepository,
                            SagaVersionRepository sagaVersionRepository,
                            CharacterRepository characterRepository,
                            CharacterMapper characterMapper,
                            LocationCharacterRepository locationCharacterRepository,
                            AuditService auditService) {
        this.locationRepository = locationRepository;
        this.sagaVersionRepository = sagaVersionRepository;
        this.characterRepository = characterRepository;
        this.characterMapper = characterMapper;
        this.locationCharacterRepository = locationCharacterRepository;
        this.auditService = auditService;
    }

    public Collection<CharacterDto> getCharacterEntries(){
        return characterRepository.findAll()
                .stream()
                .map(characterMapper::mapToDto)
                .collect(Collectors.toSet());
    }

    public Collection<CharacterNameDto> getCharacterNameEntries(){
        return characterRepository.findAll()
                .stream()
                .map(characterMapper::mapToNameDto)
                .collect(Collectors.toSet());
    }

    public CharacterDto getCharacterEntryById(int id){
        return characterMapper.mapToDto(characterRepository.findById(id).orElseThrow(()
                -> new ResourceNotFoundException("Character not found")));

    }

    public CharacterDto saveCharacterEntry(CharacterDto characterDto){
        CharacterEntity characterEntity = new CharacterEntity();

        characterEntity.setName(characterDto.getName());
        characterEntity.setSpecies(characterDto.getSpecies());
        characterEntity.setSex(characterDto.getSex());
        characterEntity.setNotes(characterDto.getNotes());

        updateLocations(characterEntity, characterDto);
        updateSagaVersions(characterEntity, characterDto);

        CharacterDto characterToReturn = characterMapper.mapToDto(characterRepository.save(characterEntity));
        auditService.logCrudEvent(Action.CREATE, ENTITY_NAME, characterToReturn.getName(), characterToReturn.getId());
        return characterToReturn;
    }

    public CharacterDto updateCharacterEntry(CharacterDto characterDto){
        CharacterEntity characterEntity = characterRepository.findById(characterDto.getId()).orElseThrow(()
                -> new ResourceNotFoundException("Character entry not found in DB"));

        characterEntity.setId(characterDto.getId());
        characterEntity.setName(characterDto.getName());
        characterEntity.setSpecies(characterDto.getSpecies());
        characterEntity.setSex(characterDto.getSex());
        characterEntity.setNotes(characterDto.getNotes());

        updateLocations(characterEntity, characterDto);
        updateSagaVersions(characterEntity, characterDto);

        CharacterDto characterToReturn = characterMapper.mapToDto(characterRepository.save(characterEntity));
        auditService.logCrudEvent(Action.UPDATE, ENTITY_NAME, characterToReturn.getName(), characterToReturn.getId());
        return characterToReturn;
    }

    private void updateLocations(CharacterEntity characterEntity, CharacterDto characterDto) {

        //Map of location-character join entities already associated with this character. Indexed by location ID.
        Map<Integer, LocationCharacterEntity> currentLocationCharacters = characterEntity.getLocationCharacterEntities()
                .stream()
                .collect(Collectors.toMap(locationCharacterEntity -> locationCharacterEntity.getLocationEntity().getId(), Function.identity()));

        //IDs of locations to be joined to this character
        Set<Integer> newCharacterLocationIds = characterDto.getCharacterLocationDtos()
                .stream()
                .map(CharacterLocationDto::getLocationId)
                .collect(Collectors.toSet());

        //For each location-character entity attached to character...
        for (CharacterLocationDto characterLocationDto : characterDto.getCharacterLocationDtos()) {
            LocationCharacterEntity locationCharacterCurrent = currentLocationCharacters.get(characterLocationDto.getLocationId());

            //Location-character entity exists already. Update.
            if (locationCharacterCurrent != null) {
                locationCharacterCurrent.setSignificantAssociation(characterLocationDto.getSignificantAssociation());
            }

            //Location-character entity does not exist yet. Add.
            else {
                locationRepository.findById(characterLocationDto.getLocationId()).ifPresent(locationEntity -> {
                    locationEntity.addCharacter(characterEntity, characterLocationDto.getSignificantAssociation());
                });
            }
        }

        //If set of IDs does not include locations previously associated with
        // this character, remove them.
        locationCharacterRepository.findByCharacterEntityId(characterDto.getId()).forEach(locationCharacter -> {
            if (!newCharacterLocationIds.contains(locationCharacter.getLocationEntity().getId())) {
                locationCharacter.getLocationEntity().removeCharacter(characterEntity);
            }
        });
    }

    private void updateSagaVersions(CharacterEntity characterEntity, CharacterDto characterDto){

        Set<Integer> newIds = characterDto.getSagaVersionIds();

        for (SagaVersionEntity sagaVersionEntity : new HashSet<>(characterEntity.getSagaVersionEntities())){
            if (!newIds.contains(sagaVersionEntity.getId())){
                sagaVersionEntity.removeCharacter(characterEntity);
            }
        }

        for (Integer sagaVersionId : newIds){
            sagaVersionRepository.findById(sagaVersionId).ifPresent(sagaVersion ->
                    sagaVersion.addCharacter(characterEntity));
        }
    }

    public void deleteCharacterEntryById(int id) {

        //Remove character from locations and saga versions before deletion
        characterRepository.findById(id).ifPresent(characterEntity -> {
            for (LocationCharacterEntity locationCharacterEntity : new HashSet<>(characterEntity.getLocationCharacterEntities())){
                locationCharacterEntity.getLocationEntity().removeCharacter(characterEntity);
            }

            for (SagaVersionEntity sagaVersionEntity : new HashSet<>(characterEntity.getSagaVersionEntities())) {
                sagaVersionEntity.removeCharacter(characterEntity);
            }

            characterRepository.delete(characterEntity);
            auditService.logCrudEvent(Action.DELETE, ENTITY_NAME, characterEntity.getName(), characterEntity.getId());
        });
    }

    public void deleteAll(){
        characterRepository.deleteAll();
    }
}
