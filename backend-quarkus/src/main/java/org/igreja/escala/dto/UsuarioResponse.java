package org.igreja.escala.dto;

import org.igreja.escala.entity.Usuario;
import org.igreja.escala.enums.PerfilUsuario;

public record UsuarioResponse(
    Long id,
    String email,
    PerfilUsuario perfil,
    boolean ativo,
    Long voluntarioId,
    String voluntarioNome
) {
    public static UsuarioResponse fromEntity(Usuario usuario) {
        return new UsuarioResponse(
            usuario.getId(),
            usuario.getEmail(),
            usuario.getPerfil(),
            usuario.isAtivo(),
            usuario.getVoluntario() != null ? usuario.getVoluntario().getId() : null,
            usuario.getVoluntario() != null ? usuario.getVoluntario().getNome() : null
        );
    }
}
