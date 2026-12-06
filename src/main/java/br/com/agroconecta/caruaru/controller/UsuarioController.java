package br.com.agroconecta.caruaru.controller;

import br.com.agroconecta.caruaru.dto.NovoUsuarioRequest;
import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.enums.PerfilUsuario;
import br.com.agroconecta.caruaru.service.UsuarioService;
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
import org.springframework.web.bind.annotation.PutMapping;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    public ResponseEntity<List<Usuario>> listar(
            @RequestParam(required = false) PerfilUsuario perfil
    ) {
        return ResponseEntity.ok(usuarioService.listar(perfil));
    }

    @GetMapping("/ativos")
    public ResponseEntity<List<Usuario>> listarAtivos(
            @RequestParam(required = false) PerfilUsuario perfil
    ) {
        return ResponseEntity.ok(usuarioService.listarAtivos(perfil));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Usuario> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(usuarioService.buscarPorId(id));
    }

    @PostMapping("/{id}/desativar")
    public ResponseEntity<Usuario> desativar(@PathVariable Long id) {
        Usuario desativado = usuarioService.desativar(id);
        return ResponseEntity.ok(desativado);
    }

    @PostMapping
    public ResponseEntity<Usuario> cadastrar(@Valid @RequestBody NovoUsuarioRequest request) {
        Usuario criado = usuarioService.cadastrar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(criado);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> remover(@PathVariable Long id) {
        usuarioService.remover(id);
        return ResponseEntity.noContent().build();
    }
}
