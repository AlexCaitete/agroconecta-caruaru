package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovoMatchingRequest;
import br.com.agroconecta.caruaru.model.DemandaComprador;
import br.com.agroconecta.caruaru.model.LotePlantio;
import br.com.agroconecta.caruaru.model.MatchingConexao;
import br.com.agroconecta.caruaru.model.enums.StatusMatching;
import br.com.agroconecta.caruaru.repository.DemandaCompradorRepository;
import br.com.agroconecta.caruaru.repository.LotePlantioRepository;
import br.com.agroconecta.caruaru.repository.MatchingConexaoRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class MatchingConexaoService {

    private final MatchingConexaoRepository matchingRepository;
    private final LotePlantioRepository lotePlantioRepository;
    private final DemandaCompradorRepository demandaRepository;

    public MatchingConexaoService(
            MatchingConexaoRepository matchingRepository,
            LotePlantioRepository lotePlantioRepository,
            DemandaCompradorRepository demandaRepository
    ) {
        this.matchingRepository = matchingRepository;
        this.lotePlantioRepository = lotePlantioRepository;
        this.demandaRepository = demandaRepository;
    }

    public MatchingConexao registrar(NovoMatchingRequest request) {
        LotePlantio lote = lotePlantioRepository.findById(request.lotePlantioId())
                .orElseThrow(() -> new NoSuchElementException("Lote de plantio não encontrado para o id: " + request.lotePlantioId()));

        DemandaComprador demanda = demandaRepository.findById(request.demandaCompradorId())
                .orElseThrow(() -> new NoSuchElementException("Demanda não encontrada para o id: " + request.demandaCompradorId()));

        if (!lote.getCulturaId().equals(demanda.getCulturaId())) {
            throw new IllegalStateException("Não é possível conectar lote e demanda de culturas diferentes.");
        }

        if (lote.getDataEstimadaColheita().isAfter(demanda.getDataLimiteEntrega())) {
            throw new IllegalStateException("A data estimada de colheita do lote ultrapassa a data limite de entrega da demanda.");
        }

        if (!demanda.estaAbertaParaAtendimento()) {
            throw new IllegalStateException("A demanda não está aberta para novos atendimentos.");
        }

        double volumeSolicitado = request.volumeAtendido();
        if (volumeSolicitado > demanda.getVolumeRestante()) {
            throw new IllegalStateException("Volume solicitado excede o volume restante da demanda.");
        }

        lote.reservarVolume(volumeSolicitado);
        demanda.registrarAtendimento(volumeSolicitado);

        lotePlantioRepository.save(lote);
        demandaRepository.save(demanda);

        double percentual = Math.min(100.0, Math.round((volumeSolicitado / demanda.getVolumeNecessario()) * 10000.0) / 100.0);

        MatchingConexao matching = new MatchingConexao();
        matching.setLotePlantioId(lote.getId());
        matching.setDemandaCompradorId(demanda.getId());
        matching.setVolumeAtendido(volumeSolicitado);
        matching.setPercentualCompatibilidade(percentual);
        matching.setStatus(StatusMatching.PENDENTE);

        return matchingRepository.save(matching);
    }

    public List<LotePlantio> sugerirLotes(Long demandaId) {
        DemandaComprador demanda = demandaRepository.findById(demandaId)
                .orElseThrow(() -> new NoSuchElementException("Demanda não encontrada para o id: " + demandaId));

        return lotePlantioRepository.findByCulturaId(demanda.getCulturaId()).stream()
                .filter(LotePlantio::estaDisponivelParaConexao)
                .filter(lote -> !lote.getDataEstimadaColheita().isAfter(demanda.getDataLimiteEntrega()))
                .toList();
    }

    public MatchingConexao confirmar(Long id) {
        MatchingConexao matching = buscarPorId(id);
        matching.confirmar();
        return matchingRepository.save(matching);
    }

    public MatchingConexao cancelar(Long id) {
        MatchingConexao matching = buscarPorId(id);
        matching.cancelar();

        lotePlantioRepository.findById(matching.getLotePlantioId()).ifPresent(lote -> {
            lote.devolverVolume(matching.getVolumeAtendido());
            lotePlantioRepository.save(lote);
        });

        demandaRepository.findById(matching.getDemandaCompradorId()).ifPresent(demanda -> {
            demanda.estornarAtendimento(matching.getVolumeAtendido());
            demandaRepository.save(demanda);
        });

        return matchingRepository.save(matching);
    }

    public List<MatchingConexao> listar(StatusMatching status) {
        if (status != null) {
            return matchingRepository.findByStatus(status);
        }
        return matchingRepository.findAll();
    }

    public MatchingConexao buscarPorId(Long id) {
        return matchingRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Conexão de matching não encontrada para o id: " + id));
    }
}
