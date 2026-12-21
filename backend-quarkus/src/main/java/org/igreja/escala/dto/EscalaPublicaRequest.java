package org.igreja.escala.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EscalaPublicaRequest(
    @NotBlank(message = "Nome é obrigatório")
    @Size(max = 160, message = "Nome muito longo")
    String nome,

    @NotBlank(message = "Telefone é obrigatório")
    @Pattern(regexp = "^[^a-zA-Z]*(\\d[^a-zA-Z]*){10,11}$", message = "Telefone inválido")
    String telefone,

    @NotNull(message = "Evento é obrigatório")
    Long eventoId,

    @NotNull(message = "Área é obrigatória")
    Long areaId
) {
}
