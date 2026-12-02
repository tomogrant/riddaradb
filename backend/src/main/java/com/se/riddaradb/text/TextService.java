package com.se.riddaradb.text;

import com.se.riddaradb.exceptions.ResourceNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class TextService {

    final TextRepository textRepository;
    final TextMapper textMapper;

    public TextService(TextRepository textRepository, TextMapper textMapper){
        this.textRepository = textRepository;
        this.textMapper = textMapper;
    }

    public TextDto getHomeText(){
        TextEntity textEntity = textRepository.findById(1).orElseGet(() ->
                textRepository.saveAndFlush(new TextEntity(1, "", ""))
        );

        return new TextDto(textEntity.getHomeText());
    }

    public TextDto getAboutText(){
        TextEntity textEntity = textRepository.findById(1).orElseGet(() ->
                textRepository.saveAndFlush(new TextEntity(1, "", ""))
        );

        return new TextDto(textEntity.getAboutText());
    }

    public TextDto saveHomeText(TextDto homeText){
        TextEntity textEntity = textRepository.findById(1).orElseThrow(() -> new ResourceNotFoundException("Text entity not found"));

        textEntity.setHomeText(homeText.getText());

        return textMapper.mapToHomeText(textRepository.save(textEntity));
    }

    public TextDto saveAboutText(TextDto aboutText){
        TextEntity textEntity = textRepository.findById(1).orElseThrow(() -> new ResourceNotFoundException("Text entity not found"));

        textEntity.setAboutText(aboutText.getText());

        return textMapper.mapToAboutText(textRepository.save(textEntity));
    }

}
