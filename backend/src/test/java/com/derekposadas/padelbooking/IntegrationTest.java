package com.derekposadas.padelbooking;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * Base de los tests de integración: arranca la aplicación completa (seguridad, JPA, Flyway)
 * sobre H2 y con el reloj fijado. Cada test se ejecuta en una transacción que se deshace al final.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestClockConfig.class)
@Transactional
public abstract class IntegrationTest {

    protected static final String ADMIN_EMAIL = "admin@test.local";
    protected static final String ADMIN_PASSWORD = "admin-test-1234";

    private static final Pattern TOKEN = Pattern.compile("\"token\"\\s*:\\s*\"([^\"]+)\"");

    @Autowired
    protected MockMvc mvc;

    protected ResultActions postJson(String url, String token, String json) throws Exception {
        var request = post(url).contentType(MediaType.APPLICATION_JSON).content(json);
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        return mvc.perform(request);
    }

    protected ResultActions getWithToken(String url, String token) throws Exception {
        var request = get(url);
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        return mvc.perform(request);
    }

    /** Registra un jugador y devuelve su token. */
    protected String registerPlayer(String email) throws Exception {
        String body = postJson("/api/auth/register", null, """
                {"fullName":"Jugador de prueba","email":"%s","password":"password123"}
                """.formatted(email))
                .andReturn().getResponse().getContentAsString();
        return extractToken(body);
    }

    protected String loginAdmin() throws Exception {
        String body = postJson("/api/auth/login", null, """
                {"email":"%s","password":"%s"}
                """.formatted(ADMIN_EMAIL, ADMIN_PASSWORD))
                .andReturn().getResponse().getContentAsString();
        return extractToken(body);
    }

    private static String extractToken(String json) {
        Matcher matcher = TOKEN.matcher(json);
        if (!matcher.find()) {
            throw new IllegalStateException("La respuesta no contiene token: " + json);
        }
        return matcher.group(1);
    }
}
