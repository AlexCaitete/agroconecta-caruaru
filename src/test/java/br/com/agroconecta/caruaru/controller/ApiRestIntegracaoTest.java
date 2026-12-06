package br.com.agroconecta.caruaru.controller;

import br.com.agroconecta.caruaru.dto.NovaDemandaRequest;
import br.com.agroconecta.caruaru.dto.NovoLotePlantioRequest;
import br.com.agroconecta.caruaru.dto.NovoMatchingRequest;
import br.com.agroconecta.caruaru.dto.NovoUsuarioRequest;
import br.com.agroconecta.caruaru.model.CulturaCatalogo;
import br.com.agroconecta.caruaru.model.DemandaComprador;
import br.com.agroconecta.caruaru.model.LotePlantio;
import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.enums.PerfilUsuario;
import br.com.agroconecta.caruaru.model.enums.TipoDemanda;
import br.com.agroconecta.caruaru.service.CulturaCatalogoService;
import br.com.agroconecta.caruaru.service.DemandaCompradorService;
import br.com.agroconecta.caruaru.service.LotePlantioService;
import br.com.agroconecta.caruaru.service.UsuarioService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ApiRestIntegracaoTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private CulturaCatalogoService culturaService;

    @Autowired
    private UsuarioService usuarioService;

    @Autowired
    private LotePlantioService lotePlantioService;

    @Autowired
    private DemandaCompradorService demandaService;


    // TESTE 1: Listagem de culturas

    @Test
    void deveListarCulturasCadastradasNaInicializacao() throws Exception {

        mockMvc.perform(get("/api/culturas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$[0].id").isNumber());
    }


    // TESTE 2: Cadastro de usuário válido

    @Test
    void deveCadastrarUsuarioComDadosValidos() throws Exception {

        String email = "teste." + UUID.randomUUID() + "@email.com";

        mockMvc.perform(post("/api/usuarios")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "nomeCompleto": "João da Silva",
                                    "telefone": "81999990001",
                                    "email": "%s",
                                    "comunidadeBairro": "Centro",
                                    "perfil": "PRODUTOR"
                                }
                                """.formatted(email)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.nomeCompleto").value("João da Silva"));
    }


    // TESTE 3: Cadastro de usuário com dados inválidos

    @Test
    void naoDeveCadastrarUsuarioComEmailInvalido() throws Exception {

        mockMvc.perform(post("/api/usuarios")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "nomeCompleto": "Maria da Silva",
                                    "telefone": "81999990002",
                                    "email": "email-invalido",
                                    "comunidadeBairro": "Centro",
                                    "perfil": "COMPRADOR"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erro").exists());
    }


    // TESTE 4: Busca de usuário inexistente

    @Test
    void deveRetornar404AoBuscarUsuarioInexistente() throws Exception {

        mockMvc.perform(get("/api/usuarios/9999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.erro").exists());
    }


    // TESTE 5: Matching entre culturas diferentes

    @Test
    void naoDeveCriarMatchingEntreCulturasDiferentes() throws Exception {

        List<CulturaCatalogo> culturas = culturaService.listar();

        assertTrue(
                culturas.size() >= 2,
                "É necessário ter pelo menos duas culturas cadastradas."
        );

        CulturaCatalogo culturaLote = culturas.get(0);
        CulturaCatalogo culturaDemanda = culturas.get(1);

        // Cadastro do produtor

        Usuario produtor = usuarioService.cadastrar(
                new NovoUsuarioRequest(
                        "Produtor Teste",
                        "81999990003",
                        "produtor." + UUID.randomUUID() + "@email.com",
                        "Zona Rural",
                        PerfilUsuario.PRODUTOR
                )
        );

        // Cadastro do comprador

        Usuario comprador = usuarioService.cadastrar(
                new NovoUsuarioRequest(
                        "Comprador Teste",
                        "81999990004",
                        "comprador." + UUID.randomUUID() + "@email.com",
                        "Centro",
                        PerfilUsuario.COMPRADOR
                )
        );

        // Cadastro do lote

        LocalDate dataPlantio = LocalDate.now()
                .minusDays(culturaLote.getCicloMedioDias() + 1L);

        LotePlantio lote = lotePlantioService.cadastrar(
                new NovoLotePlantioRequest(
                        produtor.getId(),
                        culturaLote.getId(),
                        "Lote de Teste",
                        dataPlantio,
                        100.0
                )
        );

        // Cadastro da demanda

        DemandaComprador demanda = demandaService.cadastrar(
                new NovaDemandaRequest(
                        comprador.getId(),
                        culturaDemanda.getId(),
                        50.0,
                        LocalDate.now().plusDays(30),
                        TipoDemanda.COMERCIAL_PRIVADA,
                        "Demanda de Teste",
                        "Demanda criada para teste de integração."
                )
        );

        // Tentativa de matching com culturas diferentes

        NovoMatchingRequest matchingRequest = new NovoMatchingRequest(
                lote.getId(),
                demanda.getId(),
                50.0
        );

        mockMvc.perform(post("/api/matchings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                    "lotePlantioId": %d,
                                    "demandaCompradorId": %d,
                                    "volumeAtendido": 50.0
                                }
                                """.formatted(
                                matchingRequest.lotePlantioId(),
                                matchingRequest.demandaCompradorId()
                        )))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.erro").exists())
                .andExpect(jsonPath("$.erro").value(
                        org.hamcrest.Matchers.containsString("culturas diferentes")
                ));
    }
}
