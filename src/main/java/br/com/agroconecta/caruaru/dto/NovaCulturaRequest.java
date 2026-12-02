package br.com.agroconecta.caruaru.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record NovaCulturaRequest(
        @NotBlank(message = "O nome da cultura é obrigatório.")
        String nome,

        @NotNull(message = "O ciclo médio em dias é obrigatório.")
        @Positive(message = "O ciclo médio em dias deve ser maior que zero.")
        Integer cicloMedioDias,

        @NotBlank(message = "A unidade de medida é obrigatória.")
        String unidadeMedida,

        String iconeIdentificador
) {
}
