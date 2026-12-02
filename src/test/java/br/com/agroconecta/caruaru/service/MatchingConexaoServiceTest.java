package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovoMatchingRequest;
import br.com.agroconecta.caruaru.model.DemandaComprador;
import br.com.agroconecta.caruaru.model.LotePlantio;
import br.com.agroconecta.caruaru.model.MatchingConexao;
import br.com.agroconecta.caruaru.model.enums.StatusDemanda;
import br.com.agroconecta.caruaru.model.enums.StatusLotePlantio;
import br.com.agroconecta.caruaru.model.enums.StatusMatching;
import br.com.agroconecta.caruaru.model.enums.TipoDemanda;
import br.com.agroconecta.caruaru.repository.DemandaCompradorRepository;
import br.com.agroconecta.caruaru.repository.LotePlantioRepository;
import br.com.agroconecta.caruaru.repository.MatchingConexaoRepository;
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
class MatchingConexaoServiceTest {

    @Mock
    private MatchingConexaoRepository matchingRepository;

    @Mock
    private LotePlantioRepository lotePlantioRepository;

    @Mock
    private DemandaCompradorRepository demandaRepository;

    private MatchingConexaoService matchingService;

    @BeforeEach
    void setUp() {
        matchingService = new MatchingConexaoService(matchingRepository, lotePlantioRepository, demandaRepository);
    }

    @Test
    void deveRegistrarMatchingAtualizandoVolumeEStatusDoLoteEDaDemanda() {
        LotePlantio lote = criarLote(1L, 10L, 300.0, LocalDate.now().plusDays(10));
        DemandaComprador demanda = criarDemanda(2L, 10L, 300.0, LocalDate.now().plusDays(20));

        when(lotePlantioRepository.findById(1L)).thenReturn(Optional.of(lote));
        when(demandaRepository.findById(2L)).thenReturn(Optional.of(demanda));
        when(lotePlantioRepository.save(any(LotePlantio.class))).thenAnswer(inv -> inv.getArgument(0));
        when(demandaRepository.save(any(DemandaComprador.class))).thenAnswer(inv -> inv.getArgument(0));
        when(matchingRepository.save(any(MatchingConexao.class))).thenAnswer(inv -> inv.getArgument(0));

        MatchingConexao resultado = matchingService.registrar(new NovoMatchingRequest(1L, 2L, 300.0));

        assertEquals(StatusMatching.PENDENTE, resultado.getStatus());
        assertEquals(100.0, resultado.getPercentualCompatibilidade());
        assertEquals(0.0, lote.getVolumeDisponivel());
        assertEquals(StatusLotePlantio.COMERCIALIZADO, lote.getStatus());
        assertEquals(300.0, demanda.getVolumeAtendido());
        assertEquals(StatusDemanda.ATENDIDA, demanda.getStatus());
    }

    @Test
    void naoDevePermitirMatchingEntreCulturasDiferentes() {
        LotePlantio lote = criarLote(1L, 10L, 300.0, LocalDate.now().plusDays(10));
        DemandaComprador demanda = criarDemanda(2L, 99L, 150.0, LocalDate.now().plusDays(20));

        when(lotePlantioRepository.findById(1L)).thenReturn(Optional.of(lote));
        when(demandaRepository.findById(2L)).thenReturn(Optional.of(demanda));

        assertThrows(
                IllegalStateException.class,
                () -> matchingService.registrar(new NovoMatchingRequest(1L, 2L, 100.0))
        );
    }

    @Test
    void naoDevePermitirMatchingQuandoVolumeSolicitadoExcedeDisponivelNoLote() {
        LotePlantio lote = criarLote(1L, 10L, 100.0, LocalDate.now().plusDays(10));
        DemandaComprador demanda = criarDemanda(2L, 10L, 250.0, LocalDate.now().plusDays(20));

        when(lotePlantioRepository.findById(1L)).thenReturn(Optional.of(lote));
        when(demandaRepository.findById(2L)).thenReturn(Optional.of(demanda));

        assertThrows(
                IllegalStateException.class,
                () -> matchingService.registrar(new NovoMatchingRequest(1L, 2L, 150.0))
        );
    }

    @Test
    void naoDevePermitirMatchingQuandoColheitaUltrapassaPrazoDaDemanda() {
        LotePlantio lote = criarLote(1L, 10L, 300.0, LocalDate.now().plusDays(40));
        DemandaComprador demanda = criarDemanda(2L, 10L, 200.0, LocalDate.now().plusDays(15));

        when(lotePlantioRepository.findById(1L)).thenReturn(Optional.of(lote));
        when(demandaRepository.findById(2L)).thenReturn(Optional.of(demanda));

        assertThrows(
                IllegalStateException.class,
                () -> matchingService.registrar(new NovoMatchingRequest(1L, 2L, 100.0))
        );
    }

    @Test
    void deveDevolverVolumeAoCancelarMatchingEImpedirConfirmacaoAposCancelamento() {
        LotePlantio lote = criarLote(1L, 10L, 200.0, LocalDate.now().plusDays(10));
        lote.reservarVolume(200.0);

        DemandaComprador demanda = criarDemanda(2L, 10L, 200.0, LocalDate.now().plusDays(20));
        demanda.registrarAtendimento(200.0);

        MatchingConexao matching = new MatchingConexao();
        matching.setId(5L);
        matching.setLotePlantioId(1L);
        matching.setDemandaCompradorId(2L);
        matching.setVolumeAtendido(200.0);
        matching.setPercentualCompatibilidade(100.0);
        matching.setStatus(StatusMatching.PENDENTE);

        when(matchingRepository.findById(5L)).thenReturn(Optional.of(matching));
        when(lotePlantioRepository.findById(1L)).thenReturn(Optional.of(lote));
        when(demandaRepository.findById(2L)).thenReturn(Optional.of(demanda));
        when(matchingRepository.save(any(MatchingConexao.class))).thenAnswer(inv -> inv.getArgument(0));

        MatchingConexao cancelado = matchingService.cancelar(5L);

        assertEquals(StatusMatching.CANCELADA, cancelado.getStatus());
        assertEquals(200.0, lote.getVolumeDisponivel());
        assertEquals(StatusLotePlantio.EM_CRESCIMENTO, lote.getStatus());
        assertEquals(0.0, demanda.getVolumeAtendido());
        assertEquals(StatusDemanda.ABERTA, demanda.getStatus());

        assertThrows(IllegalStateException.class, () -> matchingService.confirmar(5L));
    }

    private LotePlantio criarLote(Long id, Long culturaId, double volume, LocalDate colheita) {
        LotePlantio lote = new LotePlantio();
        lote.setId(id);
        lote.setProdutorId(1L);
        lote.setCulturaId(culturaId);
        lote.setNomeLote("Lote Teste");
        lote.setDataPlantio(LocalDate.now());
        lote.setDataEstimadaColheita(colheita);
        lote.setVolumeEstimado(volume);
        lote.setVolumeDisponivel(volume);
        lote.setStatus(StatusLotePlantio.EM_CRESCIMENTO);
        return lote;
    }

    private DemandaComprador criarDemanda(Long id, Long culturaId, double volume, LocalDate limite) {
        DemandaComprador demanda = new DemandaComprador();
        demanda.setId(id);
        demanda.setCompradorId(2L);
        demanda.setCulturaId(culturaId);
        demanda.setVolumeNecessario(volume);
        demanda.setVolumeAtendido(0.0);
        demanda.setDataLimiteEntrega(limite);
        demanda.setTipoDemanda(TipoDemanda.COMERCIAL_PRIVADA);
        demanda.setStatus(StatusDemanda.ABERTA);
        return demanda;
    }
}
