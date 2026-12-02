package com.se.riddaradb.global;

import java.text.Normalizer;
import java.util.Map;

public class TextNormaliser {
    private static final Map<String, String> SPECIAL_CHARACTERS_MAP = Map.of(
            "þ", "th",
            "ð", "d",
            "æ", "ae",
            "œ", "oe",
            "ø", "o",
            "ǫ", "o"
    );

    public static String normalise(String input){
        if (input == null) return "";

        //Strips out diacritics
        String normalizedInput = Normalizer.normalize(input.toLowerCase(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");

        //For each special character in map, replaces that character in the input with its normalised equivalent
        for (Map.Entry<String, String> entry : SPECIAL_CHARACTERS_MAP.entrySet()){
            normalizedInput = normalizedInput.replace(entry.getKey(), entry.getValue());
        }

        return normalizedInput;
    }
}
