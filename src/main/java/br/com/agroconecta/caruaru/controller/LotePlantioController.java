package br.com.agroconecta.caruaru.controller;

import br.com.agroconecta.caruaru.dto.NovoLotePlantioRequest;
import br.com.agroconecta.caruaru.model.LotePlantio;
import br.com.agroconecta.caruaru.model.enums.StatusLotePlantio;
import br.com.agroconecta.caruaru.service.LotePlantioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/lotes-plantio")
public class LotePlantioController {

    private final LotePlantioService lotePlantioService;

    public LotePlantioController(LotePlantioService lotePlantioService) {
        this.lotePlantioService = lotePlantioService;
    }

    @GetMapping
    public ResponseEntity<List<LotePlantio>> listar(
            @RequestParam(required = false) StatusLotePlantio status,
            @RequestParam(required = false) Long culturaId
    ) {
        return ResponseEntity.ok(lotePlantioService.listar(status, culturaId));
    }

    @GetMapping("/disponiveis")
    public ResponseEntity<List<LotePlantio>> listarDisponiveis() {
        return ResponseEntity.ok(lotePlantioService.listarDisponiveis());
    }

    @GetMapping("/produtor/{produtorId}")
    public ResponseEntity<List<LotePlantio>> listarPorProdutor(@PathVariable Long produtorId) {
        return ResponseEntity.ok(lotePlantioService.listarPorProdutor(produtorId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<LotePlantio> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(lotePlantioService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<LotePlantio> cadastrar(@Valid @RequestBody NovoLotePlantioRequest request) {
        LotePlantio criado = lotePlantioService.cadastrar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(criado);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        lotePlantioService.remover(id);
        return ResponseEntity.noContent().build();
    }
}
