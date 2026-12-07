package br.com.agroconecta.caruaru.controller;

import br.com.agroconecta.caruaru.dto.NovaCulturaRequest;
import br.com.agroconecta.caruaru.model.CulturaCatalogo;
import br.com.agroconecta.caruaru.service.CulturaCatalogoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(
        name = "Culturas",
        description = "Gerenciamento do catálogo de culturas agrícolas"
)
public class CulturaCatalogoController {

    private final CulturaCatalogoService culturaService;

    public CulturaCatalogoController(CulturaCatalogoService culturaService) {
        this.culturaService = culturaService;
    }

    @GetMapping
    @Operation(
            summary = "Listar culturas",
            description = "Retorna todas as culturas ou filtra pelo nome (ex.: ?nome=milho)."
    )
    public ResponseEntity<List<CulturaCatalogo>> listar(
            @RequestParam(required = false) String nome
    ) {
        return ResponseEntity.ok(culturaService.listar(nome));
    }

    @GetMapping("/{id}")
    @Operation(
            summary = "Buscar cultura por identificador",
            description = "Busca uma cultura específica utilizando seu ID."
    )
    public ResponseEntity<CulturaCatalogo> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(culturaService.buscarPorId(id));
    }

    @PostMapping
    @Operation(
            summary = "Cadastrar uma nova cultura",
            description = "Registra uma nova cultura agrícola no catálogo."
    )
    public ResponseEntity<CulturaCatalogo> cadastrar(@Valid @RequestBody NovaCulturaRequest request) {
        CulturaCatalogo criada = culturaService.cadastrar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(criada);
    }

    @DeleteMapping("/{id}")
    @Operation(
            summary = "Remover uma cultura",
            description = "Remove uma cultura do catálogo utilizando seu ID."
    )
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        culturaService.remover(id);
        return ResponseEntity.noContent().build();
    }
}
