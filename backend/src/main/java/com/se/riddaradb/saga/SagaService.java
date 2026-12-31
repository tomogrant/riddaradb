package com.se.riddaradb.saga;

import com.se.riddaradb.audit.Action;
import com.se.riddaradb.audit.AuditService;
import com.se.riddaradb.bib.BibEntity;
import com.se.riddaradb.bib.BibRepository;
import com.se.riddaradb.character.CharacterEntity;
import com.se.riddaradb.character.CharacterRepository;
import com.se.riddaradb.exceptions.ResourceNotFoundException;
import com.se.riddaradb.location.LocationEntity;
import com.se.riddaradb.location.LocationRepository;
import com.se.riddaradb.ms.MsRepository;
import com.se.riddaradb.sagaversion.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional
public class SagaService {

    final SagaRepository sagaRepository;
    final SagaMapper sagaMapper;
    final SagaVersionRepository sagaVersionRepository;
    final SagaVersionService sagaVersionService;
    final SagaVersionMapper sagaVersionMapper;
    final SagaMsRepository sagaMsRepository;
    final BibRepository bibRepository;
    final MsRepository msRepository;
    final LocationRepository locationRepository;
    final CharacterRepository characterRepository;
    final AuditService auditService;

    private final String ENTITY_NAME = "SAGA";

    public SagaService(SagaRepository sagaRepository,
                       SagaMapper sagaMapper,
                       SagaVersionRepository sagaVersionRepository,
                       SagaVersionService sagaVersionService,
                       SagaVersionMapper sagaVersionMapper,
                       SagaMsRepository sagaMsRepository,
                       BibRepository bibRepository,
                       MsRepository msRepository,
                       LocationRepository locationRepository,
                       CharacterRepository characterRepository,
                       AuditService auditService) {

        this.sagaRepository = sagaRepository;
        this.sagaMapper = sagaMapper;
        this.sagaVersionRepository = sagaVersionRepository;
        this.sagaVersionService = sagaVersionService;
        this.sagaVersionMapper = sagaVersionMapper;
        this.sagaMsRepository = sagaMsRepository;
        this.bibRepository = bibRepository;
        this.msRepository = msRepository;
        this.locationRepository = locationRepository;
        this.characterRepository = characterRepository;
        this.auditService = auditService;
    }

    public Set<SagaResponseDto> getSagas(){
        return sagaRepository.findAll()
                .stream()
                .map(sagaMapper::mapToResponseDto)
                .collect(Collectors.toSet());
    }

    public SagaResponseDto getSagaById(int id){
            return sagaMapper.mapToResponseDto(sagaRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Saga with ID " + id + " not found in DB")));
    }

    public Set<SagaTitleDto> getSagaTitles(){
        return sagaRepository.findAll()
                .stream()
                .map(sagaMapper::mapToSagaTitle)
                .collect(Collectors.toSet());
    }

    public Set<SagaDetailsDto> getSagaDetails(){
        return sagaRepository.findAll()
                .stream()
                .map(sagaMapper::mapToSagaDetails)
                .collect(Collectors.toSet());
    }

    public SagaResponseDto updateSaga(SagaRequestDto sagaRequestDto){

        SagaEntity sagaEntity = sagaRepository.findById(sagaRequestDto.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Saga not found in database"));

        sagaEntity.setTitle(sagaRequestDto.getTitle());
        sagaEntity.setTranslatedTitle(sagaRequestDto.getTranslatedTitle());
        sagaEntity.setPageAuthor(sagaRequestDto.getPageAuthor());
        sagaEntity.setDescription(sagaRequestDto.getDescription());
        sagaEntity.setTranslated(sagaRequestDto.getTranslated());
        sagaEntity.setPublished(sagaRequestDto.getPublished());

        updateSagaVersions(sagaEntity, sagaRequestDto);

        sagaEntity.setBibEntities(new HashSet<>(bibRepository.findAllById(sagaRequestDto.getBibIds())));

        updateMs(sagaEntity, sagaRequestDto);

        SagaResponseDto sagaToReturn = sagaMapper.mapToResponseDto(sagaRepository.save(sagaEntity));
        auditService.logCrudEvent(Action.UPDATE, ENTITY_NAME, sagaToReturn.getTitle(), sagaToReturn.getId());
        return sagaToReturn;
    }

    public SagaResponseDto saveSaga(SagaRequestDto sagaRequestDto){

        SagaEntity sagaEntity = new SagaEntity(
                null,
                sagaRequestDto.getTitle(),
                sagaRequestDto.getTranslatedTitle(),
                sagaRequestDto.getPageAuthor(),
                sagaRequestDto.getDescription(),
                sagaRequestDto.getTranslated(),
                sagaRequestDto.getPublished()
        );

        // This is actually optimal for objects which are not created in the saga menu,
        // as you're just linking the saga to objects which already exist via ID. The only
        // exceptions are composite tables (for e.g. SagaMS) and objects which ARE created in
        // the saga menu, like saga versions.

        updateBibEntries(sagaEntity, sagaRequestDto);
        updateMs(sagaEntity, sagaRequestDto);

        //Saga versions
        for (SagaVersionRequestDto sagaVersionRequestDto : sagaRequestDto.getSagaVersions()){
            SagaVersionEntity sagaVersionEntity = new SagaVersionEntity(
                    null,
                    sagaVersionRequestDto.getTitle(),
                    sagaVersionRequestDto.getAbbreviation(),
                    sagaVersionRequestDto.getDescription(),
                    sagaVersionRequestDto.getDate());

            updateCharacters(sagaVersionEntity, sagaVersionRequestDto);
            updateLocations(sagaVersionEntity, sagaVersionRequestDto);

            sagaEntity.addSagaVersion(sagaVersionEntity);
        }

        SagaResponseDto sagaToReturn = sagaMapper.mapToResponseDto(this.sagaRepository.save(sagaEntity));
        auditService.logCrudEvent(Action.CREATE, ENTITY_NAME, sagaToReturn.getTitle(), sagaToReturn.getId());
        return sagaToReturn;
    }

    void updateSagaVersions(SagaEntity sagaEntity, SagaRequestDto sagaRequestDto){
        Set<Integer> currentSagaVersions = sagaEntity.getSagaVersionEntities()
                .stream()
                .map(SagaVersionEntity::getId)
                .collect(Collectors.toSet());

        Set<Integer> newSagaVersions = sagaRequestDto.getSagaVersions()
                .stream()
                .map(SagaVersionRequestDto::getId)
                .collect(Collectors.toSet());

        for (SagaVersionRequestDto sagaVersionDto : sagaRequestDto.getSagaVersions()){
            //Incoming saga version is new and lacks ID; add to saga version
            if (sagaVersionDto.getId() == null){
                SagaVersionEntity sagaVersionEntity = new SagaVersionEntity(null,
                        sagaVersionDto.getTitle(),
                        sagaVersionDto.getAbbreviation(),
                        sagaVersionDto.getDescription(),
                        sagaVersionDto.getDate()
                );

                updateLocations(sagaVersionEntity, sagaVersionDto);
                updateCharacters(sagaVersionEntity, sagaVersionDto);

                sagaEntity.addSagaVersion(sagaVersionEntity);
            }
            else{
                //If saga version already present, update it
                SagaVersionEntity sagaVersionEntity =  sagaEntity.getSagaVersionEntities()
                        .stream()
                        .filter(entity -> Objects.equals(entity.getId(), sagaVersionDto.getId()))
                        .findFirst()
                        .orElseThrow(() -> new ResourceNotFoundException("Saga version not found"));

                sagaVersionEntity.setTitle(sagaVersionDto.getTitle());
                sagaVersionEntity.setAbbreviation(sagaVersionDto.getAbbreviation());
                sagaVersionEntity.setDescription(sagaVersionDto.getDescription());
                sagaVersionEntity.setDate(sagaVersionDto.getDate());

                updateLocations(sagaVersionEntity, sagaVersionDto);
                updateCharacters(sagaVersionEntity, sagaVersionDto);
            }
        }

        for (SagaVersionEntity sagaVersionEntity : new HashSet<>(sagaEntity.getSagaVersionEntities())) {
            if (!newSagaVersions.contains(sagaVersionEntity.getId())) {
                sagaEntity.removeSagaVersion(sagaVersionEntity);
            }
        }
    }

    void updateMs(SagaEntity sagaEntity, SagaRequestDto sagaRequestDto){

        //Map of saga-MS join entities already associated with this saga. Indexed by MS ID.
        Map<Integer, SagaMsEntity> currentSagaMss = sagaEntity.getSagaMsEntities()
                .stream()
                .collect(Collectors.toMap(sagaMsEntity -> sagaMsEntity.getMsEntity().getId(), Function.identity()));

        //IDs of manuscripts to be joined to this motif
        Set<Integer> newSagaMsIds = sagaRequestDto.getSagaMsDtos()
                .stream()
                .map(SagaMsDto::getMsId)
                .collect(Collectors.toSet());

        //For each saga-MS entity attached to saga...
        for (SagaMsDto sagaMsDto : sagaRequestDto.getSagaMsDtos()){
            SagaMsEntity sagaMsCurrent = currentSagaMss.get(sagaMsDto.getMsId());

            //Saga-MS exists already. Update.
            if (sagaMsCurrent != null){
                sagaMsCurrent.setFolioNumber(sagaMsDto.getFolioNumber());
                sagaMsCurrent.setNote(sagaMsDto.getNote());
            }

            //Saga-MS entity does not exist in DB. Fetch MS and attach to saga.
            else{
                msRepository.findById(sagaMsDto.getMsId()).ifPresent(ms -> {
                    sagaEntity.addMs(ms, sagaMsDto.getFolioNumber(), sagaMsDto.getNote());
                });
            }
        }

        //If set of IDs does not include manuscripts previously associated with
        // this saga, remove them.
        sagaMsRepository.findBySagaEntityId(sagaRequestDto.getId()).forEach(sagaMs -> {
            if (!newSagaMsIds.contains(sagaMs.getMsEntity().getId())){
                sagaEntity.removeMs(msRepository.findById(sagaMs.getMsEntity().getId())
                        .orElseThrow(() -> new ResourceNotFoundException("MS entity not found in database")));
            }
        });
    }

    private void updateBibEntries(SagaEntity sagaEntity, SagaRequestDto sagaDto){

        Set<Integer> newIds = sagaDto.getBibIds();

        for (BibEntity bibEntity : sagaEntity.getBibEntities()){
            if (!newIds.contains(bibEntity.getId())){
                sagaEntity.removeBib(bibEntity);
            }
        }

        for (Integer bibId : newIds){
            bibRepository.findById(bibId).ifPresent(sagaEntity::addBib);
        }
    }

    private void updateLocations(SagaVersionEntity sagaVersionEntity, SagaVersionRequestDto sagaVersionDto){

        Set<Integer> newIds = sagaVersionDto.getLocationIds();

        for (LocationEntity locationEntity : sagaVersionEntity.getLocationEntities()){
            if (!newIds.contains(locationEntity.getId())){
                sagaVersionEntity.removeLocation(locationEntity);
            }
        }

        for (Integer locationId : newIds){
            locationRepository.findById(locationId).ifPresent(sagaVersionEntity::addLocation);
        }
    }

    private void updateCharacters(SagaVersionEntity sagaVersionEntity, SagaVersionRequestDto sagaVersionDto){

        Set<Integer> newIds = sagaVersionDto.getCharacterIds();

        for (CharacterEntity characterEntity : sagaVersionEntity.getCharacterEntities()){
            if (!newIds.contains(characterEntity.getId())){
                sagaVersionEntity.removeCharacter(characterEntity);
            }
        }

        for (Integer characterId : newIds){
            characterRepository.findById(characterId).ifPresent(sagaVersionEntity::addCharacter);
        }
    }

    public void deleteSagaById(int id) {

        sagaRepository.findById(id).ifPresent(sagaEntity -> {
            for (SagaVersionEntity sagaVersionEntity : new HashSet<>(sagaEntity.getSagaVersionEntities())){
                sagaVersionEntity.detachAllEntities();
                sagaEntity.removeSagaVersion(sagaVersionEntity);
            }

            for(BibEntity bibEntity : new HashSet<>(sagaEntity.getBibEntities())){
                sagaEntity.removeBib(bibEntity);
            }

            sagaRepository.delete(sagaEntity);
            auditService.logCrudEvent(Action.DELETE, ENTITY_NAME, sagaEntity.getTitle(), sagaEntity.getId());
        });
    }

    public void deleteAll(){
        sagaRepository.deleteAll();
    }
}
