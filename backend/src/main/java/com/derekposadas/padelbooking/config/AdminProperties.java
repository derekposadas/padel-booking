package com.derekposadas.padelbooking.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Administrador que se crea al arrancar si no existe ({@code padel.admin.*}). */
@ConfigurationProperties("padel.admin")
public record AdminProperties(String email, String password, String fullName) {
}
