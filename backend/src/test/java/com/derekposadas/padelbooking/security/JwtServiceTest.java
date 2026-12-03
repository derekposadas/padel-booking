package com.derekposadas.padelbooking.security;

import com.derekposadas.padelbooking.config.SecurityProperties;
import com.derekposadas.padelbooking.user.Role;
import com.derekposadas.padelbooking.user.User;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String SECRET = "test-secret-test-secret-test-secret-0123456789";
    private static final Instant NOW = Instant.parse("2026-06-10T08:00:00Z");

    private final User user = user();

    private static User user() {
        User user = new User("Ana Torres", "ana@test.com", null, "hash", Role.PLAYER, NOW);
        ReflectionTestUtils.setField(user, "id", 7L);
        return user;
    }

    private static JwtService service(String secret, Instant now) {
        return new JwtService(new SecurityProperties(secret, 60, List.of()), Clock.fixed(now, ZoneOffset.UTC));
    }

    @Test
    @DisplayName("Un token emitido se puede leer y contiene los datos del usuario")
    void issueAndParse() {
        JwtService jwt = service(SECRET, NOW);

        JwtService.IssuedToken token = jwt.issue(user);

        assertThat(token.expiresAt()).isEqualTo(NOW.plus(Duration.ofMinutes(60)));
        assertThat(jwt.parse(token.token()))
                .contains(new AuthUser(7L, "ana@test.com", "Ana Torres", Role.PLAYER));
    }

    @Test
    @DisplayName("Un token caducado no es válido")
    void expiredTokenIsRejected() {
        String token = service(SECRET, NOW).issue(user).token();

        assertThat(service(SECRET, NOW.plus(Duration.ofMinutes(61))).parse(token)).isEmpty();
    }

    @Test
    @DisplayName("Un token firmado con otra clave o manipulado no es válido")
    void tamperedTokenIsRejected() {
        String token = service(SECRET, NOW).issue(user).token();

        assertThat(service("otra-clave-otra-clave-otra-clave-0123456789", NOW).parse(token)).isEmpty();
        assertThat(service(SECRET, NOW).parse(token + "x")).isEmpty();
        assertThat(service(SECRET, NOW).parse("no-es-un-jwt")).isEmpty();
    }
}
