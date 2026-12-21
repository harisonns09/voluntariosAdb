package org.igreja.escala.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CadastroRequest(
    @NotBlank(message = "Nome é obrigatório")
    @Size(max = 160, message = "Nome deve ter no máximo 160 caracteres")
    String nome,

    @NotBlank(message = "Telefone é obrigatório")
    @Size(max = 30, message = "Telefone deve ter no máximo 30 caracteres")
    String telefone,

    @NotBlank(message = "E-mail é obrigatório")
    @Email(message = "E-mail inválido")
    @Size(max = 180, message = "E-mail deve ter no máximo 180 caracteres")
    String email,

    @NotBlank(message = "Senha é obrigatória")
    @Size(min = 6, max = 100, message = "Senha deve ter entre 6 e 100 caracteres")
    String senha
) {
}
