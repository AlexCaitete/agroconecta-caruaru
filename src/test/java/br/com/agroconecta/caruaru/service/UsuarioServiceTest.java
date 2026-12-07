package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovoUsuarioRequest;
import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.LotePlantio;
import br.com.agroconecta.caruaru.model.DemandaComprador;
import br.com.agroconecta.caruaru.model.enums.PerfilUsuario;
import br.com.agroconecta.caruaru.repository.UsuarioRepository;
import br.com.agroconecta.caruaru.repository.LotePlantioRepository;
import br.com.agroconecta.caruaru.repository.DemandaCompradorRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private LotePlantioRepository lotePlantioRepository;

    @Mock
    private DemandaCompradorRepository demandaRepository;

    private UsuarioService usuarioService;

    @BeforeEach
    void setUp() {
        usuarioService = new UsuarioService(
                usuarioRepository,
                lotePlantioRepository,
                demandaRepository
        );
    }

    @Test
    void deveCadastrarUsuarioValido() {
        NovoUsuarioRequest request = new NovoUsuarioRequest(
                "Lucia Caminos",
                "81999999999",
                "lucia@caruaru.br",
                "Centro",
                PerfilUsuario.PRODUTOR
        );

        when(usuarioRepository.existsByEmailIgnoreCase(request.email()))
                .thenReturn(false);

        when(usuarioRepository.save(any(Usuario.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        Usuario salvo = usuarioService.cadastrar(request);

        assertEquals("Lucia Caminos", salvo.getNomeCompleto());
        assertEquals("lucia@caruaru.br", salvo.getEmail());
        assertEquals(PerfilUsuario.PRODUTOR, salvo.getPerfil());
    }

    @Test
    void naoDeveCadastrarUsuarioComEmailDuplicado() {
        NovoUsuarioRequest request = new NovoUsuarioRequest(
                "Lucia Caminos",
                "81999999999",
                "lucia@caruaru.br",
                "Centro",
                PerfilUsuario.PRODUTOR
        );

        when(usuarioRepository.existsByEmailIgnoreCase(request.email()))
                .thenReturn(true);

        assertThrows(
                IllegalArgumentException.class,
                () -> usuarioService.cadastrar(request)
        );
    }

    @Test
    void deveDesativarUsuarioAtivo() {
        Usuario usuario = criarUsuario(1L);

        when(usuarioRepository.findById(1L))
                .thenReturn(Optional.of(usuario));

        when(usuarioRepository.save(any(Usuario.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        Usuario resultado = usuarioService.desativar(1L);

        assertFalse(resultado.getAtivo());
    }

    @Test
    void naoDeveDesativarUsuarioJaInativo() {
        Usuario usuario = criarUsuario(1L);
        usuario.setAtivo(false);

        when(usuarioRepository.findById(1L))
                .thenReturn(Optional.of(usuario));

        assertThrows(
                IllegalStateException.class,
                () -> usuarioService.desativar(1L)
        );
    }

    @Test
    void naoDeveRemoverUsuarioComLoteVinculado() {
        when(usuarioRepository.existsById(1L)).thenReturn(true);

        when(lotePlantioRepository.findByProdutorId(1L))
                .thenReturn(List.of(new LotePlantio()));

        when(demandaRepository.findByCompradorId(1L))
                .thenReturn(List.of());

        assertThrows(
                IllegalStateException.class,
                () -> usuarioService.remover(1L)
        );
    }

    @Test
    void naoDeveRemoverUsuarioComDemandaVinculada() {
        when(usuarioRepository.existsById(1L)).thenReturn(true);

        when(lotePlantioRepository.findByProdutorId(1L))
                .thenReturn(List.of());

        when(demandaRepository.findByCompradorId(1L))
                .thenReturn(List.of(new DemandaComprador()));

        assertThrows(
                IllegalStateException.class,
                () -> usuarioService.remover(1L)
        );
    }

    private Usuario criarUsuario(Long id) {
        Usuario usuario = new Usuario(
                "Lucia Caminos",
                "81999999999",
                "lucia@caruaru.br",
                "Centro",
                PerfilUsuario.PRODUTOR
        );

        usuario.setId(id);

        return usuario;
    }
}
