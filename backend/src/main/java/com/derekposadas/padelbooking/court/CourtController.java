package com.derekposadas.padelbooking.court;

import com.derekposadas.padelbooking.court.CourtDtos.CourtResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/courts")
@Tag(name = "Pistas")
public class CourtController {

    private final CourtService courtService;

    public CourtController(CourtService courtService) {
        this.courtService = courtService;
    }

    @GetMapping
    @Operation(summary = "Pistas activas")
    public List<CourtResponse> list() {
        return courtService.findActive();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalle de una pista")
    public CourtResponse get(@PathVariable Long id) {
        return courtService.findActiveById(id);
    }
}
