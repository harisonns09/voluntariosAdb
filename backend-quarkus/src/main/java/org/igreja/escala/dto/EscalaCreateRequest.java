package org.igreja.escala.dto;

import jakarta.validation.constraints.NotNull;

public record EscalaCreateRequest(
    @NotNull(message = "Evento é obrigatório")
    Long eventoId,

    @NotNull(message = "Área é obrigatória")
    Long areaId,

    @NotNull(message = "Voluntário é obrigatório")
    Long voluntarioId
) {
}
