package com.derekposadas.padelbooking.user;

import com.derekposadas.padelbooking.booking.BookingRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
@Tag(name = "Administración - Usuarios")
@SecurityRequirement(name = "bearerAuth")
public class AdminUserController {

    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;

    public AdminUserController(UserRepository userRepository, BookingRepository bookingRepository) {
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    @Operation(summary = "Usuarios registrados", description = "Incluye el número de reservas confirmadas de cada uno")
    public List<AdminUserResponse> list() {
        Map<Long, Long> bookingsByUser = new HashMap<>();
        for (Object[] row : bookingRepository.countConfirmedByUser()) {
            bookingsByUser.put((Long) row[0], (Long) row[1]);
        }
        return userRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(user -> new AdminUserResponse(user.getId(), user.getFullName(), user.getEmail(),
                        user.getPhone(), user.getRole(), user.getCreatedAt(),
                        bookingsByUser.getOrDefault(user.getId(), 0L)))
                .toList();
    }

    public record AdminUserResponse(Long id, String fullName, String email, String phone, Role role,
                                    Instant createdAt, long confirmedBookings) {
    }
}
