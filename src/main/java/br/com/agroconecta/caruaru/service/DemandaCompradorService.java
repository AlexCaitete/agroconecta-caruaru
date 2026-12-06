package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovaDemandaRequest;
import br.com.agroconecta.caruaru.model.DemandaComprador;
import br.com.agroconecta.caruaru.model.Usuario;
import br.com.agroconecta.caruaru.model.enums.StatusDemanda;
import br.com.agroconecta.caruaru.repository.CulturaCatalogoRepository;
import br.com.agroconecta.caruaru.repository.DemandaCompradorRepository;
import br.com.agroconecta.caruaru.repository.UsuarioRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class DemandaCompradorService {

    private final DemandaCompradorRepository demandaRepository;
    private final UsuarioRepository usuarioRepository;
    private final CulturaCatalogoRepository culturaRepository;

    public DemandaCompradorService(
            DemandaCompradorRepository demandaRepository,
            UsuarioRepository usuarioRepository,
            CulturaCatalogoRepository culturaRepository
    ) {
        this.demandaRepository = demandaRepository;
        this.usuarioRepository = usuarioRepository;
        this.culturaRepository = culturaRepository;
    }

    public DemandaComprador cadastrar(NovaDemandaRequest request) {
        Usuario comprador = usuarioRepository.findById(request.compradorId())
                .orElseThrow(() -> new NoSuchElementException("Comprador não encontrado para o id: " + request.compradorId()));

        if (!comprador.ehComprador()) {
            throw new IllegalArgumentException("Apenas usuários com perfil COMPRADOR podem cadastrar demandas.");
        }

        if (!culturaRepository.existsById(request.culturaId())) {
            throw new NoSuchElementException("Cultura não encontrada para o id: " + request.culturaId());
        }

        if (request.volumeNecessario() == null || request.volumeNecessario() <= 0) {
            throw new IllegalArgumentException("O volume necessário da demanda deve ser maior que zero.");
        }

        if (request.dataLimiteEntrega().isBefore(LocalDate.now())) {
            throw new IllegalArgumentException("A data limite de entrega não pode ser anterior à data atual.");
        }

        DemandaComprador demanda = new DemandaComprador();
        demanda.setCompradorId(comprador.getId());
        demanda.setCulturaId(request.culturaId());
        demanda.setVolumeNecessario(request.volumeNecessario());
        demanda.setVolumeAtendido(0.0);
        demanda.setDataLimiteEntrega(request.dataLimiteEntrega());
        demanda.setTipoDemanda(request.tipoDemanda());
        demanda.setTituloEdital(request.tituloEdital());
        demanda.setObservacoes(request.observacoes());
        demanda.setStatus(StatusDemanda.ABERTA);

        return demandaRepository.save(demanda);
    }

    public List<DemandaComprador> listar(StatusDemanda status) {
        if (status != null) {
            return demandaRepository.findByStatus(status);
        }
        return demandaRepository.findAll();
    }

    public List<DemandaComprador> listarAbertas() {
        return demandaRepository.findByStatusIn(
                List.of(StatusDemanda.ABERTA, StatusDemanda.PARCIALMENTE_ATENDIDA)
        );
    }

    public List<DemandaComprador> listarPorComprador(Long compradorId) {
        return demandaRepository.findByCompradorId(compradorId);
    }

    public DemandaComprador buscarPorId(Long id) {
        return demandaRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Demanda não encontrada para o id: " + id));
    }

    public DemandaComprador encerrar(Long id) {
        DemandaComprador demanda = buscarPorId(id);
        demanda.encerrar();
        return demandaRepository.save(demanda);
    }

    public void remover(Long id) {
        if (!demandaRepository.existsById(id)) {
            throw new NoSuchElementException("Demanda não encontrada para o id: " + id);
        }
        demandaRepository.deleteById(id);
    }
}
