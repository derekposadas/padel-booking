package com.derekposadas.padelbooking.common;

import org.springframework.http.HttpStatus;

/**
 * Error de negocio que se traduce directamente a una respuesta HTTP con formato Problem Details.
 * Se usan los métodos de fábrica para que los servicios no dependan de códigos HTTP concretos.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String title;

    private ApiException(HttpStatus status, String title, String detail) {
        super(detail);
        this.status = status;
        this.title = title;
    }

    public static ApiException notFound(String detail) {
        return new ApiException(HttpStatus.NOT_FOUND, "Recurso no encontrado", detail);
    }

    public static ApiException conflict(String detail) {
        return new ApiException(HttpStatus.CONFLICT, "Conflicto", detail);
    }

    /** La petición es válida pero incumple una regla del club (422). */
    public static ApiException businessRule(String detail) {
        return new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "Regla de negocio", detail);
    }

    public static ApiException badRequest(String detail) {
        return new ApiException(HttpStatus.BAD_REQUEST, "Petición incorrecta", detail);
    }

    public static ApiException unauthorized(String detail) {
        return new ApiException(HttpStatus.UNAUTHORIZED, "No autenticado", detail);
    }

    public static ApiException forbidden(String detail) {
        return new ApiException(HttpStatus.FORBIDDEN, "Acceso denegado", detail);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getTitle() {
        return title;
    }
}
