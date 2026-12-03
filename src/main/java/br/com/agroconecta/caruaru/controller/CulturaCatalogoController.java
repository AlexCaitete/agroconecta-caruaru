package br.com.agroconecta.caruaru.controller;

import br.com.agroconecta.caruaru.dto.NovaCulturaRequest;
import br.com.agroconecta.caruaru.model.CulturaCatalogo;
import br.com.agroconecta.caruaru.service.CulturaCatalogoService;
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
@RequestMapping("/api/culturas")
public class CulturaCatalogoController {

    private final CulturaCatalogoService culturaService;

    public CulturaCatalogoController(CulturaCatalogoService culturaService) {
        this.culturaService = culturaService;
    }

    @GetMapping
    public ResponseEntity<List<CulturaCatalogo>> listar(
            @RequestParam(required = false) String nome
    ) {
        return ResponseEntity.ok(culturaService.listar(nome));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CulturaCatalogo> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(culturaService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<CulturaCatalogo> cadastrar(@Valid @RequestBody NovaCulturaRequest request) {
        CulturaCatalogo criada = culturaService.cadastrar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        culturaService.remover(id);
        return ResponseEntity.noContent().build();
    }
}
