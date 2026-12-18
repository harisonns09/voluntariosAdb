package org.igreja.escala.dto;

import org.igreja.escala.entity.Indisponibilidade;

import java.time.LocalDateTime;

public record IndisponibilidadeResponse(
    Long id,
    Long voluntarioId,
    String voluntarioNome,
    LocalDateTime dataInicio,
    LocalDateTime dataFim,
    String motivo
) {
    public static IndisponibilidadeResponse fromEntity(Indisponibilidade entity) {
        return new IndisponibilidadeResponse(
            entity.getId(),
            entity.getVoluntario().getId(),
            entity.getVoluntario().getNome(),
            entity.getDataInicio(),
            entity.getDataFim(),
            entity.getMotivo()
        );
    }
}
