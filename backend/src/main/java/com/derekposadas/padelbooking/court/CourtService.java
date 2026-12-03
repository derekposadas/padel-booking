package com.derekposadas.padelbooking.court;

import com.derekposadas.padelbooking.common.ApiException;
import com.derekposadas.padelbooking.court.CourtDtos.CourtRequest;
import com.derekposadas.padelbooking.court.CourtDtos.CourtResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.List;

@Service
public class CourtService {

    private final CourtRepository courtRepository;
    private final Clock clock;

    public CourtService(CourtRepository courtRepository, Clock clock) {
        this.courtRepository = courtRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CourtResponse> findActive() {
        return courtRepository.findByActiveTrueOrderByNameAsc().stream().map(CourtResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<CourtResponse> findAll() {
        return courtRepository.findAllByOrderByNameAsc().stream().map(CourtResponse::from).toList();
    }

    /** Detalle público: las pistas inactivas no se muestran. */
    @Transactional(readOnly = true)
    public CourtResponse findActiveById(Long id) {
        return courtRepository.findById(id)
                .filter(Court::isActive)
                .map(CourtResponse::from)
                .orElseThrow(() -> ApiException.notFound("No existe la pista " + id));
    }

    @Transactional
    public CourtResponse create(CourtRequest request) {
        String name = request.name().trim();
        if (courtRepository.existsByNameIgnoreCase(name)) {
            throw ApiException.conflict("Ya existe una pista llamada " + name);
        }
        Court court = new Court(name, blankToNull(request.description()), request.indoor(), request.price(),
                request.peakPrice(), request.activeOrDefault(), clock.instant());
        return CourtResponse.from(courtRepository.save(court));
    }

    @Transactional
    public CourtResponse update(Long id, CourtRequest request) {
        Court court = courtRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("No existe la pista " + id));
        String name = request.name().trim();
        if (courtRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw ApiException.conflict("Ya existe una pista llamada " + name);
        }
        court.update(name, blankToNull(request.description()), request.indoor(), request.price(),
                request.peakPrice(), request.activeOrDefault());
        return CourtResponse.from(court);
    }

    /**
     * Las pistas no se borran porque tienen reservas asociadas: se desactivan y dejan de
     * aparecer para los jugadores. Las reservas futuras ya hechas se mantienen.
     */
    @Transactional
    public void deactivate(Long id) {
        Court court = courtRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("No existe la pista " + id));
        court.deactivate();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
