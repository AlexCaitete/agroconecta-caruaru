package br.com.agroconecta.caruaru.repository;

import br.com.agroconecta.caruaru.model.LotePlantio;
import br.com.agroconecta.caruaru.model.enums.StatusLotePlantio;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LotePlantioRepository extends JpaRepository<LotePlantio, Long> {
    List<LotePlantio> findByProdutorId(Long produtorId);
    List<LotePlantio> findByCulturaId(Long culturaId);
    List<LotePlantio> findByStatus(StatusLotePlantio status);
    List<LotePlantio> findByStatusInAndVolumeDisponivelGreaterThan(
            List<StatusLotePlantio> status,
            Double volumeMinimo
    );
}
