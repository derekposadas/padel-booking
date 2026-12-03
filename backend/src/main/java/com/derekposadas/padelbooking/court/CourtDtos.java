package com.derekposadas.padelbooking.court;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public final class CourtDtos {

    private CourtDtos() {
    }

    public record CourtResponse(Long id, String name, String description, boolean indoor, BigDecimal price,
                                BigDecimal peakPrice, boolean active) {

        public static CourtResponse from(Court court) {
            return new CourtResponse(court.getId(), court.getName(), court.getDescription(), court.isIndoor(),
                    court.getPrice(), court.getPeakPrice(), court.isActive());
        }
    }

    public record CourtRequest(
            @NotBlank(message = "El nombre es obligatorio")
            @Size(max = 60, message = "El nombre no puede superar los 60 caracteres")
            String name,

            @Size(max = 500, message = "La descripción no puede superar los 500 caracteres")
            String description,

            @NotNull(message = "Indica si la pista es cubierta")
            Boolean indoor,

            @NotNull(message = "El precio es obligatorio")
            @DecimalMin(value = "0.00", message = "El precio no puede ser negativo")
            @Digits(integer = 6, fraction = 2, message = "El precio tiene un formato incorrecto")
            BigDecimal price,

            @NotNull(message = "El precio en hora punta es obligatorio")
            @DecimalMin(value = "0.00", message = "El precio no puede ser negativo")
            @Digits(integer = 6, fraction = 2, message = "El precio tiene un formato incorrecto")
            BigDecimal peakPrice,

            /* Opcional: si no se envía, la pista queda activa */
            Boolean active
    ) {
        public boolean activeOrDefault() {
            return active == null || active;
        }
    }
}
