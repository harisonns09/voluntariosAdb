package org.igreja.escala.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record IndisponibilidadeRequest(
    Long voluntarioId,

    @NotNull(message = "Data/hora de início é obrigatória")
    LocalDateTime dataInicio,

    @NotNull(message = "Data/hora de fim é obrigatória")
    LocalDateTime dataFim,

    @NotBlank(message = "Motivo é obrigatório")
    @Size(max = 400, message = "Motivo deve ter no máximo 400 caracteres")
    String motivo
) {
}
