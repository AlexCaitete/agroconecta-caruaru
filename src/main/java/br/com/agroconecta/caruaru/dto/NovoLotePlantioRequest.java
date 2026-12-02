package br.com.agroconecta.caruaru.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

public record NovoLotePlantioRequest(
        @NotNull(message = "O identificador do produtor é obrigatório.")
        Long produtorId,

        @NotNull(message = "O identificador da cultura é obrigatório.")
        Long culturaId,

        @NotBlank(message = "O nome do lote é obrigatório.")
        String nomeLote,

        @NotNull(message = "A data de plantio é obrigatória.")
        LocalDate dataPlantio,

        @NotNull(message = "O volume estimado é obrigatório.")
        @Positive(message = "O volume estimado deve ser maior que zero.")
        Double volumeEstimado
) {
}
