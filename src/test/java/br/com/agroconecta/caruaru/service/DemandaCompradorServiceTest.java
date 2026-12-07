package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovaDemandaRequest;
import br.com.agroconecta.caruaru.model.DemandaComprador;
import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.enums.PerfilUsuario;
import br.com.agroconecta.caruaru.model.enums.StatusDemanda;
import br.com.agroconecta.caruaru.model.enums.TipoDemanda;
import br.com.agroconecta.caruaru.repository.CulturaCatalogoRepository;
import br.com.agroconecta.caruaru.repository.DemandaCompradorRepository;
import br.com.agroconecta.caruaru.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DemandaCompradorServiceTest {

    @Mock private DemandaCompradorRepository demandaRepository;
    @Mock private UsuarioRepository usuarioRepository;
    @Mock private CulturaCatalogoRepository culturaRepository;

    private DemandaCompradorService service;

    @BeforeEach
    void setUp() {
        service = new DemandaCompradorService(demandaRepository, usuarioRepository, culturaRepository);
    }

    @Test
    void deveCadastrarDemandaValida() {
        when(usuarioRepository.findById(10L)).thenReturn(Optional.of(usuario(PerfilUsuario.COMPRADOR)));
        when(culturaRepository.existsById(2L)).thenReturn(true);
        when(demandaRepository.save(any(DemandaComprador.class))).thenAnswer(inv -> inv.getArgument(0));

        DemandaComprador salva = service.cadastrar(request(LocalDate.now().plusDays(30)));

        assertEquals(10L, salva.getCompradorId());
        assertEquals(0.0, salva.getVolumeAtendido());
        assertEquals(StatusDemanda.ABERTA, salva.getStatus());
    }

    @Test
    void naoDevePermitirProdutorCadastrarDemanda() {
        when(usuarioRepository.findById(10L)).thenReturn(Optional.of(usuario(PerfilUsuario.PRODUTOR)));

        assertThrows(IllegalArgumentException.class, () -> service.cadastrar(request(LocalDate.now().plusDays(30))));
        verify(demandaRepository, never()).save(any());
    }

    @Test
    void naoDeveCadastrarDemandaComDataLimiteNoPassado() {
        when(usuarioRepository.findById(10L)).thenReturn(Optional.of(usuario(PerfilUsuario.COMPRADOR)));
        when(culturaRepository.existsById(2L)).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> service.cadastrar(request(LocalDate.now().minusDays(1))));
        verify(demandaRepository, never()).save(any());
    }

    @Test
    void deveEncerrarDemandaAberta() {
        DemandaComprador demanda = demanda(StatusDemanda.ABERTA);
        when(demandaRepository.findById(5L)).thenReturn(Optional.of(demanda));
        when(demandaRepository.save(any(DemandaComprador.class))).thenAnswer(inv -> inv.getArgument(0));

        assertEquals(StatusDemanda.ENCERRADA, service.encerrar(5L).getStatus());
        verify(demandaRepository).save(demanda);
    }

    @ParameterizedTest
    @EnumSource(value = StatusDemanda.class, names = {"ATENDIDA", "ENCERRADA"})
    void naoDeveEncerrarDemandaAtendidaOuJaEncerrada(StatusDemanda status) {
        when(demandaRepository.findById(5L)).thenReturn(Optional.of(demanda(status)));

        assertThrows(IllegalStateException.class, () -> service.encerrar(5L));
        verify(demandaRepository, never()).save(any());
    }

    private Usuario usuario(PerfilUsuario perfil) {
        Usuario usuario = new Usuario("Teste", "81999990000", "teste@caruaru.br", "Centro", perfil);
        usuario.setId(10L);
        return usuario;
    }

    private NovaDemandaRequest request(LocalDate dataLimite) {
        return new NovaDemandaRequest(10L, 2L, 400.0, dataLimite, TipoDemanda.COMERCIAL_PRIVADA, null, null);
    }

    private DemandaComprador demanda(StatusDemanda status) {
        DemandaComprador demanda = new DemandaComprador();
        demanda.setStatus(status);
        return demanda;
    }
}
