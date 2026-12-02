package br.com.agroconecta.caruaru.dto;

import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.Map;

public record ErroResposta(
        int status,
        String erro,
        LocalDateTime timestamp,
        Map<String, String> campos
) {

    public static ErroResposta de(HttpStatus status, String erro) {
        return new ErroResposta(status.value(), erro, LocalDateTime.now(), Map.of());
    }

    public static ErroResposta de(HttpStatus status, String erro, Map<String, String> campos) {
        return new ErroResposta(status.value(), erro, LocalDateTime.now(), campos);
    }
}
