package org.igreja.escala.dto;

import jakarta.validation.constraints.NotNull;

public record AtualizarStatusUsuarioRequest(
    @NotNull(message = "Status ativo é obrigatório")
    Boolean ativo
) {
}
