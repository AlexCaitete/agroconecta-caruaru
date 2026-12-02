package br.com.agroconecta.caruaru.repository;

import br.com.agroconecta.caruaru.model.MatchingConexao;
import br.com.agroconecta.caruaru.model.enums.StatusMatching;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MatchingConexaoRepository extends JpaRepository<MatchingConexao, Long> {
    List<MatchingConexao> findByLotePlantioId(Long lotePlantioId);
    List<MatchingConexao> findByDemandaCompradorId(Long demandaCompradorId);
    List<MatchingConexao> findByStatus(StatusMatching status);
}
