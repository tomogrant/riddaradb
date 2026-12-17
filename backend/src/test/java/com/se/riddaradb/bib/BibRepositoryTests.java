package com.se.riddaradb.bib;

import com.se.riddaradb.config.PostgresTestConfig;
import org.assertj.core.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser(username = "admin", roles = "ADMINISTRATOR")
@ActiveProfiles("test")
@Import(PostgresTestConfig.class)
public class BibRepositoryTests {

    @Autowired
    private BibRepository bibRepository;

    @Test
    public void BibRepository_SaveBib_ReturnsBib(){

        BibEntity bibEntity = new BibEntity(
                null,
                BibEntity.PublicationType.JOURNAL_ARTICLE,
                "Author",
                "Editor",
                "Translator",
                "Title",
                "www.url.com",
                "Book editors",
                "Journal title",
                "Book series",
                "10",
                "2",
                "Cambridge",
                "Cambridge University Press",
                "2026",
                "10-22",
                false,
                "Description"
        );

        BibEntity savedBibEntity = bibRepository.save(bibEntity);

        Assertions.assertThat(savedBibEntity).isNotNull();
        Assertions.assertThat(savedBibEntity.getAuthors()).isNotNull();
    }

}
