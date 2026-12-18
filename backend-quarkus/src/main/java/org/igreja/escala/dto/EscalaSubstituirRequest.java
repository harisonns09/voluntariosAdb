package org.igreja.escala.dto;

import jakarta.validation.constraints.NotNull;

public record EscalaSubstituirRequest(
    @NotNull(message = "Novo voluntário é obrigatório")
    Long novoVoluntarioId
) {
}
