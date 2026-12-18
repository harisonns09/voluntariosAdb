package org.igreja.escala.dto;

import org.igreja.escala.entity.Voluntario;

import java.util.Comparator;
import java.util.List;

public record VoluntarioResponse(
    Long id,
    String nome,
    String telefone,
    String email,
    boolean ativo,
    List<AreaResumoResponse> areasAptas
) {
    public static VoluntarioResponse fromEntity(Voluntario voluntario) {
        List<AreaResumoResponse> areas = voluntario.getAreasAptas().stream()
            .sorted(Comparator.comparing(a -> a.getNome(), String.CASE_INSENSITIVE_ORDER))
            .map(AreaResumoResponse::fromEntity)
            .toList();
        return new VoluntarioResponse(
            voluntario.getId(),
            voluntario.getNome(),
            voluntario.getTelefone(),
            voluntario.getEmail(),
            voluntario.isAtivo(),
            areas
        );
    }
}
