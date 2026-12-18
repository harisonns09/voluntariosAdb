package org.igreja.escala.dto;

import org.igreja.escala.entity.Area;

public record AreaResponse(
    Long id,
    String nome,
    String descricao,
    int vagasPadraoPorEvento,
    boolean ativo
) {
    public static AreaResponse fromEntity(Area area) {
        return new AreaResponse(
            area.getId(),
            area.getNome(),
            area.getDescricao(),
            area.getVagasPadraoPorEvento(),
            area.isAtivo()
        );
    }
}
