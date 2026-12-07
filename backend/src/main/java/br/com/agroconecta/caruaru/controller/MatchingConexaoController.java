package br.com.agroconecta.caruaru.controller;

import br.com.agroconecta.caruaru.dto.NovoMatchingRequest;
import br.com.agroconecta.caruaru.model.LotePlantio;
import br.com.agroconecta.caruaru.model.MatchingConexao;
import br.com.agroconecta.caruaru.model.enums.StatusMatching;
import br.com.agroconecta.caruaru.service.MatchingConexaoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/matchings")
public class MatchingConexaoController {

    private final MatchingConexaoService matchingService;

    public MatchingConexaoController(MatchingConexaoService matchingService) {
        this.matchingService = matchingService;
    }

    @GetMapping
    public ResponseEntity<List<MatchingConexao>> listar(
            @RequestParam(required = false) StatusMatching status
    ) {
        return ResponseEntity.ok(matchingService.listar(status));
    }

    @GetMapping("/sugestoes/{demandaId}")
    public ResponseEntity<List<LotePlantio>> sugerirLotes(@PathVariable Long demandaId) {
        return ResponseEntity.ok(matchingService.sugerirLotes(demandaId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<MatchingConexao> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(matchingService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<MatchingConexao> registrar(@Valid @RequestBody NovoMatchingRequest request) {
        MatchingConexao criado = matchingService.registrar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(criado);
    }

    @PostMapping("/{id}/confirmar")
    public ResponseEntity<MatchingConexao> confirmar(@PathVariable Long id) {
        return ResponseEntity.ok(matchingService.confirmar(id));
    }

    @PostMapping("/{id}/cancelar")
    public ResponseEntity<MatchingConexao> cancelar(@PathVariable Long id) {
        return ResponseEntity.ok(matchingService.cancelar(id));
    }
}
