package com.se.riddaradb.ms;

import com.se.riddaradb.audit.Action;
import com.se.riddaradb.audit.AuditService;
import com.se.riddaradb.exceptions.ResourceNotFoundException;
import com.se.riddaradb.saga.SagaMsEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.AccessDeniedException;
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional
public class MsRepositoryService {

    final MsRepositoryMapper msRepositoryMapper;
    final MsRepositoryRepository msRepositoryRepository;
    final MsRepository msRepository;
    final AuditService auditService;

    private final String ENTITY_NAME = "MS REPOSITORY";

    MsRepositoryService(MsRepositoryMapper msRepositoryMapper,
                        MsRepository msRepository,
                        MsRepositoryRepository msRepositoryRepository,
                        AuditService auditService){
        this.msRepositoryMapper = msRepositoryMapper;
        this.msRepository = msRepository;
        this.msRepositoryRepository = msRepositoryRepository;
        this.auditService = auditService;
    }

    Set<MsRepositoryDto> getMsRepositories(){
        return msRepositoryRepository.findAll()
                .stream()
                .map(msRepositoryMapper::mapToDto)
                .collect(Collectors.toSet());
    }

    MsRepositoryDto getMsRepositoryById(int id){
        return msRepositoryMapper.mapToDto(msRepositoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("MS repo not found in database")));
    }

    public MsRepositoryDto saveMsRepository(MsRepositoryDto msRepositoryDto){
        MsRepositoryEntity msRepositoryEntity = new MsRepositoryEntity();

        msRepositoryEntity.setId(msRepositoryDto.getId());
        msRepositoryEntity.setName(msRepositoryDto.getName());
        msRepositoryEntity.setCity(msRepositoryDto.getCity());
        msRepositoryEntity.setCountry(msRepositoryDto.getCountry());

        MsRepositoryDto msRepoToReturn = msRepositoryMapper.mapToDto(msRepositoryRepository.save(msRepositoryEntity));
        auditService.logCrudEvent(Action.CREATE, ENTITY_NAME, msRepoToReturn.getName(), msRepoToReturn.getId());
        return msRepoToReturn;
    }

    MsRepositoryDto updateMsRepository(MsRepositoryDto msRepositoryDto){
        MsRepositoryEntity msRepositoryEntity = msRepositoryRepository.findById(msRepositoryDto.getId())
                .orElseThrow(() -> new ResourceNotFoundException("MS repo not found in database"));

        msRepositoryEntity.setName(msRepositoryDto.getName());
        msRepositoryEntity.setCity(msRepositoryDto.getCity());
        msRepositoryEntity.setCountry(msRepositoryDto.getCountry());

        MsRepositoryDto msRepoToReturn = msRepositoryMapper.mapToDto(msRepositoryEntity);
        auditService.logCrudEvent(Action.UPDATE, ENTITY_NAME, msRepoToReturn.getName(), msRepoToReturn.getId());
        return msRepoToReturn;
    }

    void deleteMsRepositoryById(int id) throws AccessDeniedException {

        boolean isAdmin = Objects.requireNonNull(SecurityContextHolder
                        .getContext()
                        .getAuthentication())
                .getAuthorities()
                .stream()
                .anyMatch(auth ->
                        Objects.equals(auth.getAuthority(), "ROLE_ADMINISTRATOR"));

        MsRepositoryEntity msRepositoryEntity = msRepositoryRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("MS repo not found in DB"));

        //Admins can delete all MS repositories. Regular users can only delete them if they're empty.
        if (isAdmin || msRepositoryEntity.getMsEntities().isEmpty()){

            for (MsEntity msEntity : new HashSet<>(msRepositoryEntity.getMsEntities())){
                for (SagaMsEntity sagaMsEntity : new HashSet<>(msEntity.getSagaMsEntities())){
                    sagaMsEntity.getSagaEntity().removeMs(msEntity);
                }
                msRepositoryEntity.removeMs(msEntity);
            }

            msRepositoryRepository.delete(msRepositoryEntity);
            auditService.logCrudEvent(Action.DELETE, ENTITY_NAME, msRepositoryEntity.getName(), msRepositoryEntity.getId());
        }
        else {
            throw new AccessDeniedException("Unauthorised MS repo deletion request");
        }

    }

    void deleteAll(){ msRepositoryRepository.deleteAll(); }

}
