package br.com.agroconecta.caruaru.repository;

import br.com.agroconecta.caruaru.model.DemandaComprador;
import br.com.agroconecta.caruaru.model.enums.StatusDemanda;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DemandaCompradorRepository extends JpaRepository<DemandaComprador, Long> {
    List<DemandaComprador> findByCompradorId(Long compradorId);
    List<DemandaComprador> findByStatus(StatusDemanda status);
    List<DemandaComprador> findByStatusIn(List<StatusDemanda> status);
    List<DemandaComprador> findByCulturaIdAndStatusIn(Long culturaId, List<StatusDemanda> status);
}
