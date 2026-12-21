package org.igreja.escala.dto;

import jakarta.validation.constraints.NotNull;

public record AlterarVisibilidadeRequest(
    @NotNull(message = "Visibilidade é obrigatória")
    Boolean visivel
) {
}
