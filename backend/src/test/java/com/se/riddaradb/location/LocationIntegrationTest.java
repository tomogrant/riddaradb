package com.se.riddaradb.location;

import com.se.riddaradb.character.CharacterDto;
import com.se.riddaradb.character.CharacterService;
import com.se.riddaradb.character.Sex;
import com.se.riddaradb.character.Species;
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
public class LocationIntegrationTest {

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
    public void postLocation_shouldReturnLocationWithAllFieldsCorrect() throws Exception {

        LocationDto result = postLocation();

        LocationCharacterDto locationCharacterDto = result.getLocationCharacterDtos().stream().findFirst().orElseThrow();

        assertThat(result.getId()).isNotNull();
        assertThat(result.getName()).isEqualTo(createCharacterDto().getName());
        assertThat(result.getLocationCharacterDtos())
                .singleElement()
                .satisfies(element -> assertThat(element.getCharacterId()).isEqualTo(locationCharacterDto.getCharacterId()));

    }

    @Test
    public void putCharacter_shouldReturnCharacterWithAllFieldsCorrect() throws Exception {

        LocationDto locationDto = postLocation();

        locationDto.setName("Updated name");
        locationDto.setContinent(Continent.AFRICA);
        locationDto.setNotes("Updated notes");

        LocationCharacterDto locationCharacterDto = locationDto.getLocationCharacterDtos().stream().findFirst().orElseThrow();
        locationCharacterDto.setCharacterName("Updated character name");

        locationDto.setLocationCharacterDtos(Set.of(locationCharacterDto));


        MvcResult mvcResult = mockMvc.perform(put("/locations/putlocation")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(locationDto)))
                .andDo(print())
                .andExpect(status().isOk())
                .andReturn();

        LocationDto result = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), LocationDto.class);

        assertThat(result.getId()).isNotNull();
        assertThat(result.getName()).isEqualTo(locationDto.getName());
        assertThat(result.getContinent()).isEqualTo(locationDto.getContinent());
        assertThat(result.getNotes()).isEqualTo(locationDto.getNotes());
        assertThat(result.getLocationCharacterDtos())
                .singleElement()
                .satisfies(element -> assertThat(element.getCharacterId()).isEqualTo(locationCharacterDto.getCharacterId()));

    }

    @Test
    public void getLocation_shouldReturnLocations() throws Exception {

        postLocation();

        MvcResult mvcResult = mockMvc.perform(get("/locations/getlocations")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andReturn();

        Set<LocationDto> result = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>(){});

        assertThat(result).isNotEmpty();
        assertThat(result)
                .singleElement()
                .satisfies(element -> assertThat(element.getId()).isNotNull());
    }

    @Test
    public void deleteLocation_locationIsRemoved() throws Exception{

        LocationDto locationDto = postLocation();

        mockMvc.perform(delete("/locations/deletelocation/" + locationDto.getId())
                        .with(csrf()))
                .andExpect(status().isOk());

        MvcResult mvcResult = mockMvc.perform(get("/locations/getlocations")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andReturn();

        Set<LocationDto> result = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>(){});

        assertThat(result).isEmpty();
    }



    private LocationDto postLocation() throws Exception{

        LocationDto locationDto = createLocationDto();

        CharacterDto characterDto = characterService.saveCharacterEntry(createCharacterDto());

        LocationCharacterDto locationCharacterDto = createLocationCharacterDto();
        locationCharacterDto.setCharacterId(characterDto.getId());
        locationCharacterDto.setCharacterName(characterDto.getName());

        locationDto.setLocationCharacterDtos(Set.of(locationCharacterDto));

        MvcResult mvcResult = mockMvc.perform(post("/locations/postlocation")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(locationDto)))
                .andDo(print())
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readValue(mvcResult.getResponse().getContentAsString(), LocationDto.class);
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



    private LocationCharacterDto createLocationCharacterDto(){
        return new LocationCharacterDto(
                1,
                "Character name",
                true
        );
    }


}
