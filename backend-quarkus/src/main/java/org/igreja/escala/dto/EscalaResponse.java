package org.igreja.escala.dto;

import org.igreja.escala.entity.Escala;
import org.igreja.escala.enums.StatusEscala;

import java.time.LocalDateTime;

public record EscalaResponse(
    Long id,
    Long eventoId,
    String eventoTitulo,
    LocalDateTime eventoDataHoraInicio,
    LocalDateTime eventoDataHoraFim,
    Long areaId,
    String areaNome,
    Long voluntarioId,
    String voluntarioNome,
    String voluntarioTelefone,
    StatusEscala status,
    LocalDateTime dataUltimaAtualizacao
) {
    public static EscalaResponse fromEntity(Escala escala) {
        return new EscalaResponse(
            escala.getId(),
            escala.getEvento().getId(),
            escala.getEvento().getTitulo(),
            escala.getEvento().getDataHoraInicio(),
            escala.getEvento().getDataHoraFim(),
            escala.getArea().getId(),
            escala.getArea().getNome(),
            escala.getVoluntario().getId(),
            escala.getVoluntario().getNome(),
            escala.getVoluntario().getTelefone(),
            escala.getStatus(),
            escala.getDataUltimaAtualizacao()
        );
    }
}
