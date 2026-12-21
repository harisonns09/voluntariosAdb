package org.igreja.escala.dto;

import org.igreja.escala.entity.Voluntario;

public record VoluntarioResponse(
    Long id,
    String nome,
    String telefone,
    String email,
    boolean ativo
) {
    public static VoluntarioResponse fromEntity(Voluntario voluntario) {
        return new VoluntarioResponse(
            voluntario.getId(),
            voluntario.getNome(),
            voluntario.getTelefone(),
            voluntario.getEmail(),
            voluntario.isAtivo()
        );
    }
}
