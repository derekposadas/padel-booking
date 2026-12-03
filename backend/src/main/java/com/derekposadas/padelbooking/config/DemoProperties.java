package com.derekposadas.padelbooking.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Datos de demostración ({@code padel.demo.*}). */
@ConfigurationProperties("padel.demo")
public record DemoProperties(boolean enabled) {
}
