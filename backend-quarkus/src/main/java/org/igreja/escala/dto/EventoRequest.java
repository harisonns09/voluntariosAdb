package org.igreja.escala.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record EventoRequest(
    @NotBlank(message = "Título do evento é obrigatório")
    @Size(max = 200, message = "Título deve ter no máximo 200 caracteres")
    String titulo,

    @NotNull(message = "Data/hora de início é obrigatória")
    LocalDateTime dataHoraInicio,

    @NotNull(message = "Data/hora de fim é obrigatória")
    LocalDateTime dataHoraFim,

    @Size(max = 1000, message = "Observações devem ter no máximo 1000 caracteres")
    String observacoes
) {
}
