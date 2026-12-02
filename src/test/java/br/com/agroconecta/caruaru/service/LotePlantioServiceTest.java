package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovoLotePlantioRequest;
import br.com.agroconecta.caruaru.model.CulturaCatalogo;
import br.com.agroconecta.caruaru.model.LotePlantio;
import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.enums.PerfilUsuario;
import br.com.agroconecta.caruaru.repository.CulturaCatalogoRepository;
import br.com.agroconecta.caruaru.repository.LotePlantioRepository;
import br.com.agroconecta.caruaru.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LotePlantioServiceTest {

    @Mock
    private LotePlantioRepository lotePlantioRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private CulturaCatalogoRepository culturaRepository;

    private LotePlantioService lotePlantioService;

    @BeforeEach
    void setUp() {
        lotePlantioService = new LotePlantioService(lotePlantioRepository, usuarioRepository, culturaRepository);
    }

    @Test
    void deveCadastrarLoteCalculandoDataEstimadaDeColheita() {
        Usuario produtor = new Usuario("João da Silva", "81999990001", "joao@caruaru.br", "Sítio Peladas", PerfilUsuario.PRODUTOR);
        produtor.setId(1L);

        CulturaCatalogo milho = new CulturaCatalogo();
        milho.setId(2L);
        milho.setNome("Milho Verde");
        milho.setCicloMedioDias(90);
        milho.setUnidadeMedida("espiga");

        LocalDate dataPlantio = LocalDate.now();
        NovoLotePlantioRequest request = new NovoLotePlantioRequest(1L, 2L, "Lote Milho Safra 1", dataPlantio, 500.0);

        when(usuarioRepository.findById(1L)).thenReturn(Optional.of(produtor));
        when(culturaRepository.findById(2L)).thenReturn(Optional.of(milho));
        when(lotePlantioRepository.save(any(LotePlantio.class))).thenAnswer(inv -> inv.getArgument(0));

        LotePlantio salvo = lotePlantioService.cadastrar(request);

        assertEquals(dataPlantio.plusDays(90), salvo.getDataEstimadaColheita());
        assertEquals(500.0, salvo.getVolumeEstimado());
        assertEquals(500.0, salvo.getVolumeDisponivel());
    }

    @Test
    void naoDevePermitirCompradorCadastrarLoteDePlantio() {
        Usuario comprador = new Usuario("Mercado Central", "81999990002", "mercado@caruaru.br", "Centro", PerfilUsuario.COMPRADOR);
        comprador.setId(10L);

        NovoLotePlantioRequest request = new NovoLotePlantioRequest(10L, 1L, "Lote Inválido", LocalDate.now(), 200.0);

        when(usuarioRepository.findById(10L)).thenReturn(Optional.of(comprador));

        assertThrows(IllegalArgumentException.class, () -> lotePlantioService.cadastrar(request));
    }
}
