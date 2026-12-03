package com.derekposadas.padelbooking;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Fija el "ahora" de los tests en el miércoles 10 de junio de 2026 a las 10:00 (Madrid),
 * para que los resultados no dependan del día en que se ejecutan.
 */
@TestConfiguration
public class TestClockConfig {

    public static final ZoneId ZONE = ZoneId.of("Europe/Madrid");
    public static final LocalDateTime NOW = LocalDateTime.of(2026, 6, 10, 10, 0);

    @Bean
    @Primary
    Clock testClock() {
        return Clock.fixed(NOW.atZone(ZONE).toInstant(), ZONE);
    }
}
