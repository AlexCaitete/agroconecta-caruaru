package br.com.agroconecta.caruaru.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record NovoMatchingRequest(
        @NotNull(message = "O identificador do lote de plantio é obrigatório.")
        Long lotePlantioId,

        @NotNull(message = "O identificador da demanda do comprador é obrigatório.")
        Long demandaCompradorId,

        @NotNull(message = "O volume atendido é obrigatório.")
        @Positive(message = "O volume atendido deve ser maior que zero.")
        Double volumeAtendido
) {
}
