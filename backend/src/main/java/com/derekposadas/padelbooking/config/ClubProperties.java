package com.derekposadas.padelbooking.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.LocalTime;
import java.time.ZoneId;

/** Horario y datos generales del club ({@code padel.club.*}). */
@ConfigurationProperties("padel.club")
public record ClubProperties(
        String name,
        ZoneId zone,
        LocalTime openingTime,
        LocalTime closingTime,
        int slotMinutes,
        LocalTime peakStart
) {
    public ClubProperties {
        if (slotMinutes <= 0) {
            throw new IllegalArgumentException("padel.club.slot-minutes debe ser mayor que 0");
        }
        if (!openingTime.isBefore(closingTime)) {
            throw new IllegalArgumentException("padel.club.opening-time debe ser anterior a closing-time");
        }
    }
}
