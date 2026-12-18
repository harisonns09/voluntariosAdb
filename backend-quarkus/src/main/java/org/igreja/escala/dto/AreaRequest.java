package org.igreja.escala.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AreaRequest(
    @NotBlank(message = "Nome da área é obrigatório")
    @Size(max = 120, message = "Nome da área deve ter no máximo 120 caracteres")
    String nome,

    @Size(max = 500, message = "Descrição deve ter no máximo 500 caracteres")
    String descricao,

    @Min(value = 1, message = "Vagas padrão por evento deve ser no mínimo 1")
    int vagasPadraoPorEvento,

    Boolean ativo
) {
}
