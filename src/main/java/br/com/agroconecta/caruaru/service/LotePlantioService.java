package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovoLotePlantioRequest;
import br.com.agroconecta.caruaru.model.CulturaCatalogo;
import br.com.agroconecta.caruaru.model.LotePlantio;
import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.enums.StatusLotePlantio;
import br.com.agroconecta.caruaru.repository.CulturaCatalogoRepository;
import br.com.agroconecta.caruaru.repository.LotePlantioRepository;
import br.com.agroconecta.caruaru.repository.UsuarioRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class LotePlantioService {

    private final LotePlantioRepository lotePlantioRepository;
    private final UsuarioRepository usuarioRepository;
    private final CulturaCatalogoRepository culturaRepository;

    public LotePlantioService(
            LotePlantioRepository lotePlantioRepository,
            UsuarioRepository usuarioRepository,
            CulturaCatalogoRepository culturaRepository
    ) {
        this.lotePlantioRepository = lotePlantioRepository;
        this.usuarioRepository = usuarioRepository;
        this.culturaRepository = culturaRepository;
    }

    public LotePlantio cadastrar(NovoLotePlantioRequest request) {
        Usuario produtor = usuarioRepository.findById(request.produtorId())
                .orElseThrow(() -> new NoSuchElementException("Produtor não encontrado para o id: " + request.produtorId()));

        if (!produtor.ehProdutor()) {
            throw new IllegalArgumentException("Apenas usuários com perfil PRODUTOR podem cadastrar lotes de plantio.");
        }

        CulturaCatalogo cultura = culturaRepository.findById(request.culturaId())
                .orElseThrow(() -> new NoSuchElementException("Cultura não encontrada para o id: " + request.culturaId()));

        if (request.volumeEstimado() == null || request.volumeEstimado() <= 0) {
            throw new IllegalArgumentException("O volume estimado do lote deve ser maior que zero.");
        }

        LocalDate previsaoColheita = request.dataPlantio().plusDays(cultura.getCicloMedioDias());
        StatusLotePlantio statusInicial = !previsaoColheita.isAfter(LocalDate.now())
                ? StatusLotePlantio.PRONTO_PARA_COLHEITA
                : StatusLotePlantio.EM_CRESCIMENTO;

        LotePlantio lote = new LotePlantio();
        lote.setProdutorId(produtor.getId());
        lote.setCulturaId(cultura.getId());
        lote.setNomeLote(request.nomeLote().trim());
        lote.setDataPlantio(request.dataPlantio());
        lote.setDataEstimadaColheita(previsaoColheita);
        lote.setVolumeEstimado(request.volumeEstimado());
        lote.setVolumeDisponivel(request.volumeEstimado());
        lote.setStatus(statusInicial);

        return lotePlantioRepository.save(lote);
    }

    public List<LotePlantio> listar(StatusLotePlantio status, Long culturaId) {
        if (status != null) {
            return lotePlantioRepository.findByStatus(status);
        }
        if (culturaId != null) {
            return lotePlantioRepository.findByCulturaId(culturaId);
        }
        return lotePlantioRepository.findAll();
    }

    public List<LotePlantio> listarDisponiveis() {
        return lotePlantioRepository.findByStatusInAndVolumeDisponivelGreaterThan(
                List.of(StatusLotePlantio.EM_CRESCIMENTO, StatusLotePlantio.PRONTO_PARA_COLHEITA),
                0.0
        );
    }

    public List<LotePlantio> listarPorProdutor(Long produtorId) {
        return lotePlantioRepository.findByProdutorId(produtorId);
    }

    public LotePlantio buscarPorId(Long id) {
        return lotePlantioRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Lote de plantio não encontrado para o id: " + id));
    }

    public void remover(Long id) {
        if (!lotePlantioRepository.existsById(id)) {
            throw new NoSuchElementException("Lote de plantio não encontrado para o id: " + id);
        }
        lotePlantioRepository.deleteById(id);
    }
}
