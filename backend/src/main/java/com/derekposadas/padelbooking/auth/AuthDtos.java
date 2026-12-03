package com.derekposadas.padelbooking.auth;

import com.derekposadas.padelbooking.user.UserResponse;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/** Peticiones y respuestas de autenticación. */
public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 100, message = "El nombre no puede superar los 100 caracteres")
            String fullName,

            @NotBlank(message = "El email es obligatorio")
            @Email(message = "El email no es válido")
            @Size(max = 150, message = "El email no puede superar los 150 caracteres")
            String email,

            @Pattern(regexp = "^$|^\\+?[0-9 ]{9,20}$", message = "El teléfono no es válido")
            String phone,

            @NotBlank(message = "La contraseña es obligatoria")
            @Size(min = 8, max = 72, message = "La contraseña debe tener entre 8 y 72 caracteres")
            String password
    ) {
    }

    public record LoginRequest(
            @NotBlank(message = "El email es obligatorio")
            String email,

            @NotBlank(message = "La contraseña es obligatoria")
            String password
    ) {
    }

    public record AuthResponse(String token, Instant expiresAt, UserResponse user) {
    }
}
