package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovoUsuarioRequest;
import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.enums.PerfilUsuario;
import br.com.agroconecta.caruaru.repository.UsuarioRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;

    public UsuarioService(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public Usuario cadastrar(NovoUsuarioRequest request) {
        if (usuarioRepository.existsByEmailIgnoreCase(request.email())) {
            throw new IllegalArgumentException("Já existe um usuário cadastrado com o e-mail informado.");
        }

        Usuario usuario = new Usuario(
                request.nomeCompleto().trim(),
                request.telefone().trim(),
                request.email().trim().toLowerCase(),
                request.comunidadeBairro().trim(),
                request.perfil()
        );
        return usuarioRepository.save(usuario);
    }

    public List<Usuario> listar(PerfilUsuario perfil) {
        if (perfil != null) {
            return usuarioRepository.findByPerfil(perfil);
        }
        return usuarioRepository.findAll();
    }

    public Usuario buscarPorId(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Usuário não encontrado para o id: " + id));
    }

    public void remover(Long id) {
        if (!usuarioRepository.existsById(id)) {
            throw new NoSuchElementException("Usuário não encontrado para o id: " + id);
        }
        usuarioRepository.deleteById(id);
    }
}
