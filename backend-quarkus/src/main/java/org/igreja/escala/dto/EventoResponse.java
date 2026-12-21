package org.igreja.escala.dto;

import org.igreja.escala.entity.Evento;

import java.time.LocalDateTime;

public record EventoResponse(
    Long id,
    String titulo,
    LocalDateTime dataHoraInicio,
    LocalDateTime dataHoraFim,
    String observacoes,
    boolean visivel
) {
    public static EventoResponse fromEntity(Evento evento) {
        return new EventoResponse(
            evento.getId(),
            evento.getTitulo(),
            evento.getDataHoraInicio(),
            evento.getDataHoraFim(),
            evento.getObservacoes(),
            evento.isVisivel()
        );
    }
}
