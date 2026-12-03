package com.derekposadas.padelbooking.auth;

import com.derekposadas.padelbooking.auth.AuthDtos.AuthResponse;
import com.derekposadas.padelbooking.auth.AuthDtos.LoginRequest;
import com.derekposadas.padelbooking.auth.AuthDtos.RegisterRequest;
import com.derekposadas.padelbooking.common.ApiException;
import com.derekposadas.padelbooking.security.JwtService;
import com.derekposadas.padelbooking.user.Role;
import com.derekposadas.padelbooking.user.User;
import com.derekposadas.padelbooking.user.UserRepository;
import com.derekposadas.padelbooking.user.UserResponse;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final Clock clock;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService,
                       Clock clock) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.clock = clock;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("Ya existe una cuenta con ese email");
        }
        String phone = request.phone() == null || request.phone().isBlank() ? null : request.phone().trim();
        User user = userRepository.save(new User(request.fullName().trim(), email, phone,
                passwordEncoder.encode(request.password()), Role.PLAYER, clock.instant()));
        return toResponse(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(normalizeEmail(request.email()))
                .filter(u -> passwordEncoder.matches(request.password(), u.getPasswordHash()))
                // Mismo mensaje en ambos casos para no revelar qué emails están registrados
                .orElseThrow(() -> ApiException.unauthorized("Email o contraseña incorrectos"));
        return toResponse(user);
    }

    private AuthResponse toResponse(User user) {
        JwtService.IssuedToken token = jwtService.issue(user);
        return new AuthResponse(token.token(), token.expiresAt(), UserResponse.from(user));
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
