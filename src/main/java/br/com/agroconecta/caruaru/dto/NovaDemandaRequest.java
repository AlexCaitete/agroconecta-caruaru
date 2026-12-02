package br.com.agroconecta.caruaru.dto;

import br.com.agroconecta.caruaru.model.enums.TipoDemanda;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

public record NovaDemandaRequest(
        @NotNull(message = "O identificador do comprador é obrigatório.")
        Long compradorId,

        @NotNull(message = "O identificador da cultura é obrigatório.")
        Long culturaId,

        @NotNull(message = "O volume necessário é obrigatório.")
        @Positive(message = "O volume necessário deve ser maior que zero.")
        Double volumeNecessario,

        @NotNull(message = "A data limite de entrega é obrigatória.")
        LocalDate dataLimiteEntrega,

        @NotNull(message = "O tipo da demanda é obrigatório.")
        TipoDemanda tipoDemanda,

        String tituloEdital,
        String observacoes
) {
}
