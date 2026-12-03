package com.derekposadas.padelbooking.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.nio.charset.StandardCharsets;
import java.util.List;

/** Configuración de seguridad ({@code padel.security.*}). */
@ConfigurationProperties("padel.security")
public record SecurityProperties(
        String jwtSecret,
        long jwtExpirationMinutes,
        List<String> corsAllowedOrigins
) {
    public SecurityProperties {
        if (jwtSecret == null || jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("JWT_SECRET debe tener al menos 32 caracteres");
        }
        corsAllowedOrigins = corsAllowedOrigins == null ? List.of() : List.copyOf(corsAllowedOrigins);
    }
}
