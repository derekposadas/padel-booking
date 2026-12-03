package com.derekposadas.padelbooking.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
@OpenAPIDefinition(info = @Info(
        title = "Padel Booking API",
        version = "0.1.0",
        description = "API REST para la reserva de pistas de pádel: disponibilidad, reservas y administración del club.",
        contact = @Contact(name = "Derek Posadas Saucedo", url = "https://derekposadas.github.io")))
@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")
public class AppConfig {

    /**
     * Reloj con la zona horaria del club. Se inyecta en lugar de llamar a {@code LocalDate.now()}
     * para que los tests puedan fijar la fecha y hora.
     */
    @Bean
    Clock clock(ClubProperties club) {
        return Clock.system(club.zone());
    }
}
