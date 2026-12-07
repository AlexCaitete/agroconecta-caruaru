package br.com.agroconecta.caruaru.controller;

import br.com.agroconecta.caruaru.dto.ErroResposta;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.NoSuchElementException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final String MENSAGEM_CORPO_INVALIDO =
            "O corpo da requisição é inválido. Verifique se o JSON está bem formado "
                    + "e se os valores dos campos (datas, números e opções como o perfil) estão corretos.";

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<ErroResposta> handleNotFound(NoSuchElementException ex) {
        return responder(HttpStatus.NOT_FOUND, ErroResposta.de(HttpStatus.NOT_FOUND, ex.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErroResposta> handleBadRequest(IllegalArgumentException ex) {
        return responder(HttpStatus.BAD_REQUEST, ErroResposta.de(HttpStatus.BAD_REQUEST, ex.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ErroResposta> handleConflict(IllegalStateException ex) {
        return responder(HttpStatus.CONFLICT, ErroResposta.de(HttpStatus.CONFLICT, ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErroResposta> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> campos = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(error -> campos.put(error.getField(), error.getDefaultMessage()));

        return responder(HttpStatus.BAD_REQUEST,
                ErroResposta.de(HttpStatus.BAD_REQUEST, "Dados inválidos na requisição.", campos));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErroResposta> handleCorpoInvalido(HttpMessageNotReadableException ex) {
        return responder(HttpStatus.BAD_REQUEST, ErroResposta.de(HttpStatus.BAD_REQUEST, MENSAGEM_CORPO_INVALIDO));
    }

    private ResponseEntity<ErroResposta> responder(HttpStatus status, ErroResposta corpo) {
        return ResponseEntity.status(status).body(corpo);
    }
}
