package com.derekposadas.padelbooking.security;

import com.derekposadas.padelbooking.user.Role;

/**
 * Usuario autenticado, reconstruido a partir del token JWT. Se recibe en los controladores
 * con {@code @AuthenticationPrincipal AuthUser user}.
 */
public record AuthUser(Long id, String email, String fullName, Role role) {

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
