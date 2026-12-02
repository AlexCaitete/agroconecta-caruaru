package br.com.agroconecta.caruaru;

import br.com.agroconecta.caruaru.dto.NovaDemandaRequest;
import br.com.agroconecta.caruaru.dto.NovoLotePlantioRequest;
import br.com.agroconecta.caruaru.dto.NovoMatchingRequest;
import br.com.agroconecta.caruaru.dto.NovoUsuarioRequest;
import br.com.agroconecta.caruaru.model.CulturaCatalogo;
import br.com.agroconecta.caruaru.model.DemandaComprador;
import br.com.agroconecta.caruaru.model.LotePlantio;
import br.com.agroconecta.caruaru.model.MatchingConexao;
import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.enums.PerfilUsuario;
import br.com.agroconecta.caruaru.model.enums.StatusDemanda;
import br.com.agroconecta.caruaru.model.enums.StatusLotePlantio;
import br.com.agroconecta.caruaru.model.enums.StatusMatching;
import br.com.agroconecta.caruaru.model.enums.TipoDemanda;
import br.com.agroconecta.caruaru.service.CulturaCatalogoService;
import br.com.agroconecta.caruaru.service.DemandaCompradorService;
import br.com.agroconecta.caruaru.service.LotePlantioService;
import br.com.agroconecta.caruaru.service.MatchingConexaoService;
import br.com.agroconecta.caruaru.service.UsuarioService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

@SpringBootTest
class PersistenciaIntegracaoTest {

    @Autowired
    private UsuarioService usuarioService;

    @Autowired
    private CulturaCatalogoService culturaService;

    @Autowired
    private LotePlantioService lotePlantioService;

    @Autowired
    private DemandaCompradorService demandaService;

    @Autowired
    private MatchingConexaoService matchingService;

    @Test
    void devePersistirFluxoCompletoNoSqliteERecuperarDadosPeloId() {
        CulturaCatalogo cultura = culturaService.listar().getFirst();
        assertNotNull(cultura.getId());

        Usuario produtor = usuarioService.cadastrar(new NovoUsuarioRequest(
                "Maria da Conceição",
                "81988881111",
                "maria.produtora@caruaru.br",
                "Vila Canaã",
                PerfilUsuario.PRODUTOR
        ));
        assertNotNull(produtor.getId());

        Usuario comprador = usuarioService.cadastrar(new NovoUsuarioRequest(
                "CEACA Caruaru",
                "81988882222",
                "compras@ceaca.br",
                "Cidade Alta",
                PerfilUsuario.COMPRADOR
        ));
        assertNotNull(comprador.getId());

        LotePlantio lote = lotePlantioService.cadastrar(new NovoLotePlantioRequest(
                produtor.getId(),
                cultura.getId(),
                "Lote 01 - Canaã",
                LocalDate.now().minusDays(cultura.getCicloMedioDias()),
                400.0
        ));
        assertNotNull(lote.getId());

        DemandaComprador demanda = demandaService.cadastrar(new NovaDemandaRequest(
                comprador.getId(),
                cultura.getId(),
                400.0,
                LocalDate.now().plusDays(30),
                TipoDemanda.EDITAL_PNAE,
                "Edital Merenda Escolar 2026",
                "Entrega semanal na central"
        ));
        assertNotNull(demanda.getId());

        MatchingConexao matching = matchingService.registrar(new NovoMatchingRequest(
                lote.getId(),
                demanda.getId(),
                400.0
        ));
        assertNotNull(matching.getId());

        MatchingConexao confirmado = matchingService.confirmar(matching.getId());

        LotePlantio loteRecarregado = lotePlantioService.buscarPorId(lote.getId());
        DemandaComprador demandaRecarregada = demandaService.buscarPorId(demanda.getId());
        MatchingConexao matchingRecarregado = matchingService.buscarPorId(confirmado.getId());

        assertEquals(0.0, loteRecarregado.getVolumeDisponivel());
        assertEquals(StatusLotePlantio.COMERCIALIZADO, loteRecarregado.getStatus());
        assertEquals(400.0, demandaRecarregada.getVolumeAtendido());
        assertEquals(StatusDemanda.ATENDIDA, demandaRecarregada.getStatus());
        assertEquals(StatusMatching.CONFIRMADA, matchingRecarregado.getStatus());
    }
}
