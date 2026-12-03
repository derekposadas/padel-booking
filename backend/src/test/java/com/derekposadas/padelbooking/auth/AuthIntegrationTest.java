package com.derekposadas.padelbooking.auth;

import com.derekposadas.padelbooking.IntegrationTest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthIntegrationTest extends IntegrationTest {

    @Test
    @DisplayName("Registrarse crea un jugador y devuelve un token válido")
    void registerReturnsTokenForNewPlayer() throws Exception {
        postJson("/api/auth/register", null, """
                {"fullName":"Ana Torres","email":"Ana@Test.com","phone":"600 123 456","password":"password123"}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("ana@test.com"))
                .andExpect(jsonPath("$.user.role").value("PLAYER"));
    }

    @Test
    @DisplayName("No se puede registrar dos veces el mismo email, sin importar mayúsculas")
    void registerRejectsDuplicateEmail() throws Exception {
        registerPlayer("repetido@test.com");

        postJson("/api/auth/register", null, """
                {"fullName":"Otra persona","email":"REPETIDO@test.com","password":"password123"}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Ya existe una cuenta con ese email"));
    }

    @Test
    @DisplayName("El registro valida los campos y devuelve los errores por campo")
    void registerValidatesFields() throws Exception {
        postJson("/api/auth/register", null, """
                {"fullName":"","email":"no-es-un-email","password":"corta"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.fullName").exists())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    @DisplayName("Login con contraseña incorrecta devuelve 401")
    void loginWithWrongPasswordFails() throws Exception {
        registerPlayer("pablo@test.com");

        postJson("/api/auth/login", null, """
                {"email":"pablo@test.com","password":"incorrecta"}
                """)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value("Email o contraseña incorrectos"));
    }

    @Test
    @DisplayName("Con el token se accede a /users/me; sin token, 401")
    void meRequiresToken() throws Exception {
        String token = registerPlayer("marta@test.com");

        getWithToken("/api/users/me", token)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("marta@test.com"));

        getWithToken("/api/users/me", null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.title").value("No autenticado"));

        getWithToken("/api/users/me", "token-falso")
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("El administrador se crea al arrancar")
    void adminIsCreatedOnStartup() throws Exception {
        getWithToken("/api/users/me", loginAdmin())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }
}
