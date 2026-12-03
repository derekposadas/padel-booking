package com.derekposadas.padelbooking.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Reglas de reserva ({@code padel.booking.*}). */
@ConfigurationProperties("padel.booking")
public record BookingProperties(
        int maxDaysAhead,
        int maxActivePerUser,
        int cancelMinHours
) {
}
