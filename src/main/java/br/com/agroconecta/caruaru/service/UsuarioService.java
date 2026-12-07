package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovoUsuarioRequest;
import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.enums.PerfilUsuario;
import br.com.agroconecta.caruaru.repository.UsuarioRepository;
import br.com.agroconecta.caruaru.repository.LotePlantioRepository;
import br.com.agroconecta.caruaru.repository.DemandaCompradorRepository;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final LotePlantioRepository lotePlantioRepository;
    private final DemandaCompradorRepository demandaRepository;

    public UsuarioService(
            UsuarioRepository usuarioRepository,
            LotePlantioRepository lotePlantioRepository,
            DemandaCompradorRepository demandaRepository
    ) {
        this.usuarioRepository = usuarioRepository;
        this.lotePlantioRepository = lotePlantioRepository;
        this.demandaRepository = demandaRepository;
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

    public List<Usuario> listarAtivos(PerfilUsuario perfil) {
        if (perfil != null) {
            return usuarioRepository.findByPerfilAndAtivoTrue(perfil);
        }

        return usuarioRepository.findByAtivoTrue();
    }

    public Usuario buscarPorId(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Usuário não encontrado para o id: " + id));
    }

    public Usuario desativar(Long id) {
        Usuario usuario = buscarPorId(id);
        usuario.desativar();

        return usuarioRepository.save(usuario);
    }

    public void remover(Long id) {
        if (!usuarioRepository.existsById(id)) {
            throw new NoSuchElementException("Usuário não encontrado para o id: " + id);
        }

        boolean possuiLotes = !lotePlantioRepository.findByProdutorId(id).isEmpty();
        boolean possuiDemandas = !demandaRepository.findByCompradorId(id).isEmpty();

        if (possuiLotes || possuiDemandas) {
            throw new IllegalStateException(
                    "Não é possível remover usuário com lotes ou demandas vinculados."
            );
        }

        usuarioRepository.deleteById(id);
    }
}
