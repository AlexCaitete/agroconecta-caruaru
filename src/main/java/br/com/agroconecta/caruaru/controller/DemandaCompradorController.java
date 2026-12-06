package br.com.agroconecta.caruaru.controller;

import br.com.agroconecta.caruaru.dto.NovaDemandaRequest;
import br.com.agroconecta.caruaru.model.DemandaComprador;
import br.com.agroconecta.caruaru.model.enums.StatusDemanda;
import br.com.agroconecta.caruaru.service.DemandaCompradorService;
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
@RequestMapping("/api/demandas")
public class DemandaCompradorController {

    private final DemandaCompradorService demandaService;

    public DemandaCompradorController(DemandaCompradorService demandaService) {
        this.demandaService = demandaService;
    }

    @GetMapping
    public ResponseEntity<List<DemandaComprador>> listar(
            @RequestParam(required = false) StatusDemanda status
    ) {
        return ResponseEntity.ok(demandaService.listar(status));
    }

    @GetMapping("/abertas")
    public ResponseEntity<List<DemandaComprador>> listarAbertas() {
        return ResponseEntity.ok(demandaService.listarAbertas());
    }

    @GetMapping("/comprador/{compradorId}")
    public ResponseEntity<List<DemandaComprador>> listarPorComprador(@PathVariable Long compradorId) {
        return ResponseEntity.ok(demandaService.listarPorComprador(compradorId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DemandaComprador> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(demandaService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<DemandaComprador> cadastrar(@Valid @RequestBody NovaDemandaRequest request) {
        DemandaComprador criada = demandaService.cadastrar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    @PostMapping("/{id}/encerrar")
    public ResponseEntity<DemandaComprador> encerrar(@PathVariable Long id) {
        return ResponseEntity.ok(demandaService.encerrar(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        demandaService.remover(id);
        return ResponseEntity.noContent().build();
    }
}
