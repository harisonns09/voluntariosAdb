package org.igreja.escala.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Set;

public record VoluntarioRequest(
    @NotBlank(message = "Nome do voluntário é obrigatório")
    @Size(max = 160, message = "Nome deve ter no máximo 160 caracteres")
    String nome,

    @NotBlank(message = "Telefone (WhatsApp) é obrigatório")
    @Size(max = 30, message = "Telefone deve ter no máximo 30 caracteres")
    String telefone,

    @NotBlank(message = "E-mail é obrigatório")
    @Email(message = "E-mail inválido")
    @Size(max = 180, message = "E-mail deve ter no máximo 180 caracteres")
    String email,

    Boolean ativo,

    Set<Long> areasIds
) {
}
