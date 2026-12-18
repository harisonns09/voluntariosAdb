package org.igreja.escala.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.igreja.escala.enums.PerfilUsuario;

public record RegistrarUsuarioRequest(
    @NotBlank(message = "E-mail é obrigatório")
    @Email(message = "E-mail inválido")
    String email,

    @NotBlank(message = "Senha é obrigatória")
    @Size(min = 6, max = 100, message = "Senha deve ter entre 6 e 100 caracteres")
    String senha,

    @NotNull(message = "Perfil é obrigatório")
    PerfilUsuario perfil,

    Long voluntarioId
) {
}
