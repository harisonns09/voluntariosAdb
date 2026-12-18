package org.igreja.escala.dto;

import org.igreja.escala.enums.PerfilUsuario;

public record LoginResponse(
    String token,
    String tipo,
    long expiresIn,
    String email,
    PerfilUsuario perfil,
    Long voluntarioId
) {
}
