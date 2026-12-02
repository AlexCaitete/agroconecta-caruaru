package br.com.agroconecta.caruaru.dto;

import br.com.agroconecta.caruaru.model.enums.PerfilUsuario;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record NovoUsuarioRequest(
        @NotBlank(message = "O nome completo é obrigatório.")
        String nomeCompleto,

        @NotBlank(message = "O telefone é obrigatório.")
        String telefone,

        @NotBlank(message = "O e-mail é obrigatório.")
        @Email(message = "Informe um e-mail válido.")
        String email,

        @NotBlank(message = "A comunidade ou bairro é obrigatória.")
        String comunidadeBairro,

        @NotNull(message = "O perfil do usuário (PRODUTOR ou COMPRADOR) é obrigatório.")
        PerfilUsuario perfil
) {
}
