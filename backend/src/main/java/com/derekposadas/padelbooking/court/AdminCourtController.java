package com.derekposadas.padelbooking.court;

import com.derekposadas.padelbooking.court.CourtDtos.CourtRequest;
import com.derekposadas.padelbooking.court.CourtDtos.CourtResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/courts")
@Tag(name = "Administración - Pistas")
@SecurityRequirement(name = "bearerAuth")
public class AdminCourtController {

    private final CourtService courtService;

    public AdminCourtController(CourtService courtService) {
        this.courtService = courtService;
    }

    @GetMapping
    @Operation(summary = "Todas las pistas, también las inactivas")
    public List<CourtResponse> list() {
        return courtService.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crear una pista")
    public CourtResponse create(@Valid @RequestBody CourtRequest request) {
        return courtService.create(request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Editar una pista")
    public CourtResponse update(@PathVariable Long id, @Valid @RequestBody CourtRequest request) {
        return courtService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desactivar una pista", description = "No se borra: deja de estar disponible para reservar")
    public void deactivate(@PathVariable Long id) {
        courtService.deactivate(id);
    }
}
