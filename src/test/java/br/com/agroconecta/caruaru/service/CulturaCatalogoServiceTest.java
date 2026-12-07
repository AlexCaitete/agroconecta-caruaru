package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovaCulturaRequest;
import br.com.agroconecta.caruaru.model.CulturaCatalogo;
import br.com.agroconecta.caruaru.repository.CulturaCatalogoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CulturaCatalogoServiceTest {

    @Mock
    private CulturaCatalogoRepository culturaRepository;

    private CulturaCatalogoService culturaService;

    @BeforeEach
    void setUp() {
        culturaService = new CulturaCatalogoService(culturaRepository);
    }

    private CulturaCatalogo criarCultura(Long id, String nome, int cicloMedioDias) {
        CulturaCatalogo cultura = new CulturaCatalogo();
        cultura.setId(id);
        cultura.setNome(nome);
        cultura.setCicloMedioDias(cicloMedioDias);
        cultura.setUnidadeMedida("kg");
        return cultura;
    }

    @Test
    void deveCadastrarCulturaValida() {
        NovaCulturaRequest request = new NovaCulturaRequest("  Maxixe  ", 60, " kg ", "icone-legume");
        when(culturaRepository.existsByNomeIgnoreCase("Maxixe")).thenReturn(false);
        when(culturaRepository.save(any(CulturaCatalogo.class))).thenAnswer(invocacao -> invocacao.getArgument(0));

        CulturaCatalogo cadastrada = culturaService.cadastrar(request);

        assertEquals("Maxixe", cadastrada.getNome());
        assertEquals(60, cadastrada.getCicloMedioDias());
        assertEquals("kg", cadastrada.getUnidadeMedida());
        assertEquals("icone-legume", cadastrada.getIconeIdentificador());
    }

    @Test
    void naoDevePermitirCadastrarCulturaDuplicada() {
        NovaCulturaRequest request = new NovaCulturaRequest("Milho Verde", 90, "espiga", null);
        when(culturaRepository.existsByNomeIgnoreCase("Milho Verde")).thenReturn(true);

        IllegalArgumentException erro = assertThrows(IllegalArgumentException.class,
                () -> culturaService.cadastrar(request));

        assertEquals("Já existe uma cultura cadastrada com esse nome.", erro.getMessage());
        verify(culturaRepository, never()).save(any(CulturaCatalogo.class));
    }

    @Test
    void naoDevePermitirCadastrarCulturaComCicloInvalido() {
        NovaCulturaRequest request = new NovaCulturaRequest("Maxixe", 0, "kg", null);
        when(culturaRepository.existsByNomeIgnoreCase("Maxixe")).thenReturn(false);

        IllegalArgumentException erro = assertThrows(IllegalArgumentException.class,
                () -> culturaService.cadastrar(request));

        assertEquals("O ciclo médio em dias deve ser maior que zero.", erro.getMessage());
        verify(culturaRepository, never()).save(any(CulturaCatalogo.class));
    }

    @Test
    void deveLancarErroAoBuscarCulturaComIdInexistente() {
        when(culturaRepository.findById(99L)).thenReturn(Optional.empty());

        NoSuchElementException erro = assertThrows(NoSuchElementException.class,
                () -> culturaService.buscarPorId(99L));

        assertEquals("Cultura não encontrada para o id: 99", erro.getMessage());
    }

    @Test
    void deveFiltrarCulturasPeloNome() {
        CulturaCatalogo milho = criarCultura(2L, "Milho Verde", 90);
        when(culturaRepository.findByNomeContainingIgnoreCase("milho")).thenReturn(List.of(milho));

        List<CulturaCatalogo> encontradas = culturaService.listar("  milho ");

        assertEquals(1, encontradas.size());
        assertEquals("Milho Verde", encontradas.getFirst().getNome());
        verify(culturaRepository, never()).findAll();
    }
}
