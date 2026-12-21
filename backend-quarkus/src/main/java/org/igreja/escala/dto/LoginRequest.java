package org.igreja.escala.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
    @NotBlank(message = "Telefone é obrigatório")
    @Size(max = 30, message = "Telefone deve ter no máximo 30 caracteres")
    String telefone,

    @NotBlank(message = "Senha é obrigatória")
    String senha
) {
}
