package com.se.riddaradb.character;

import com.se.riddaradb.location.Continent;
import com.se.riddaradb.location.LocationDto;
import com.se.riddaradb.location.LocationService;
import com.se.riddaradb.saga.SagaService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.EmbeddedDatabaseConnection;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultHandlers.print;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;


@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser(username="admin", roles="ADMINISTRATOR")
@ActiveProfiles("test")
@AutoConfigureTestDatabase(connection = EmbeddedDatabaseConnection.H2)
public class CharacterIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CharacterService characterService;

    @Autowired
    private SagaService sagaService;

    @Autowired
    private LocationService locationService;

    @AfterEach
    void cleanDatabase(){
        locationService.deleteAll();
        characterService.deleteAll();
    }

    @Test
    public void postCharacter_shouldReturnCharacterWithAllFieldsCorrect() throws Exception {

        CharacterDto result = postCharacter();

        CharacterLocationDto characterLocationDto = result.getCharacterLocationDtos().stream().findFirst().orElseThrow();

        assertThat(result.getId()).isNotNull();
        assertThat(result.getName()).isEqualTo(createCharacterDto().getName());
        assertThat(result.getCharacterLocationDtos())
                .singleElement()
                .satisfies(element -> assertThat(element.getLocationId()).isEqualTo(characterLocationDto.getLocationId()));

    }

    @Test
    public void putCharacter_shouldReturnCharacterWithAllFieldsCorrect() throws Exception {

        CharacterDto characterDto = postCharacter();

        characterDto.setName("Updated name");
        characterDto.setSex(Sex.FEMALE);
        characterDto.setSpecies(Species.GIANT);
        characterDto.setNotes("Updated notes");

        CharacterLocationDto characterLocationDto = characterDto.getCharacterLocationDtos().stream().findFirst().orElseThrow();
        characterLocationDto.setLocationName("Updated location name");

        characterDto.setCharacterLocationDtos(Set.of(characterLocationDto));


        MvcResult mvcResult = mockMvc.perform(put("/characters/putcharacter")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(characterDto)))
                .andDo(print())
                .andExpect(status().isOk())
                .andReturn();

        CharacterDto result = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), CharacterDto.class);

        assertThat(result.getId()).isNotNull();
        assertThat(result.getName()).isEqualTo(characterDto.getName());
        assertThat(result.getSpecies()).isEqualTo(characterDto.getSpecies());
        assertThat(result.getSex()).isEqualTo(characterDto.getSex());
        assertThat(result.getNotes()).isEqualTo(characterDto.getNotes());
        assertThat(result.getCharacterLocationDtos())
                .singleElement()
                .satisfies(element -> assertThat(element.getLocationId()).isEqualTo(characterLocationDto.getLocationId()));

    }

    @Test
    public void getCharacters_shouldReturnCharacters() throws Exception {

        postCharacter();

        MvcResult mvcResult = mockMvc.perform(get("/characters/getcharacters")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andReturn();

        Set<CharacterDto> result = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>(){});

        assertThat(result).isNotEmpty();
        assertThat(result)
                .singleElement()
                .satisfies(element -> assertThat(element.getId()).isNotNull());
    }

    @Test
    public void deleteCharacter_characterIsRemoved() throws Exception{

        CharacterDto characterDto = postCharacter();

        mockMvc.perform(delete("/characters/deletecharacter/" + characterDto.getId())
                        .with(csrf()))
                .andExpect(status().isOk());

        MvcResult mvcResult = mockMvc.perform(get("/characters/getcharacters")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andReturn();

        Set<CharacterDto> result = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>(){});

        assertThat(result).isEmpty();
    }



    private CharacterDto postCharacter() throws Exception{

        CharacterDto characterDto = createCharacterDto();

        LocationDto locationDto = locationService.saveLocationEntry(createLocationDto());

        CharacterLocationDto characterLocationDto = createCharacterLocationDto();
        characterLocationDto.setLocationId(locationDto.getId());
        characterLocationDto.setLocationName(locationDto.getName());

        characterDto.setCharacterLocationDtos(Set.of(characterLocationDto));

        MvcResult mvcResult = mockMvc.perform(post("/characters/postcharacter")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(characterDto)))
                .andDo(print())
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readValue(mvcResult.getResponse().getContentAsString(), CharacterDto.class);
    }

    private CharacterDto createCharacterDto(){
        return new CharacterDto(
                null,
                "Name",
                Species.HUMAN,
                Sex.MALE,
                "Notes"
        );
    }

    private LocationDto createLocationDto(){
        return new LocationDto(
                null,
                "Name",
                "Translation",
                Continent.EUROPE,
                "Notes"
        );
    }



    private CharacterLocationDto createCharacterLocationDto(){
        return new CharacterLocationDto(
                1,
                "Location name",
                true
        );
    }


}
