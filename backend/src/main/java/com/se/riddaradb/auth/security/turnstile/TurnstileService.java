package com.se.riddaradb.auth.security.turnstile;

import com.se.riddaradb.exceptions.TurnstileException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class TurnstileService {

    private static final String VERIFY_URL =
            "https://challenges.cloudflare.com/turnstile/v0/siteverify";

    @Value("${cloudflare.turnstile.secret-key}")
    private String secretKey;
    private final RestClient restClient;

    public TurnstileService(RestClient restClient){
        this.restClient = restClient;
    }

    public Boolean tokenValid(String token){

        if (token == null || token.isBlank()){
            return false;
        }

        try {
            MultiValueMap<String, String> formData = new LinkedMultiValueMap<>();
            formData.add("secret", secretKey);
            formData.add("response", token);

            TurnstileResponse response = restClient
                    //Starts building request
                    .post()
                    //Sets URL
                    .uri(VERIFY_URL)
                    //Form-encoded data
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    //Sets the body; we're sending the secret key and the frontend token
                    .body(formData)
                    //Executes the request
                    .retrieve()
                    //Parses the response into our TurnstileResponse class
                    .body(TurnstileResponse.class);

            return response != null && response.success();
        }

        catch (RestClientException e){
            throw new TurnstileException("Cannot connect to Turnstile");
        }
    }
}
