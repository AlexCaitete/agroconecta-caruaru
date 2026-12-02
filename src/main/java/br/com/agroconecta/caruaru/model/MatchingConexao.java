package br.com.agroconecta.caruaru.model;

import br.com.agroconecta.caruaru.model.enums.StatusMatching;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "matching_conexoes")
public class MatchingConexao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "lote_plantio_id", nullable = false)
    private Long lotePlantioId;

    @Column(name = "demanda_comprador_id", nullable = false)
    private Long demandaCompradorId;

    @Column(name = "volume_atendido", nullable = false)
    private Double volumeAtendido;

    @Column(name = "percentual_compatibilidade", nullable = false)
    private Double percentualCompatibilidade;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatusMatching status = StatusMatching.PENDENTE;

    @Column(name = "data_conexao", nullable = false)
    private LocalDateTime dataConexao = LocalDateTime.now();

    public MatchingConexao() {
    }

    public void confirmar() {
        if (this.status != StatusMatching.PENDENTE) {
            throw new IllegalStateException("Somente conexões pendentes podem ser confirmadas.");
        }
        this.status = StatusMatching.CONFIRMADA;
    }

    public void cancelar() {
        if (this.status != StatusMatching.PENDENTE) {
            throw new IllegalStateException("Somente conexões pendentes podem ser canceladas.");
        }
        this.status = StatusMatching.CANCELADA;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getLotePlantioId() { return lotePlantioId; }
    public void setLotePlantioId(Long lotePlantioId) { this.lotePlantioId = lotePlantioId; }

    public Long getDemandaCompradorId() { return demandaCompradorId; }
    public void setDemandaCompradorId(Long demandaCompradorId) { this.demandaCompradorId = demandaCompradorId; }

    public Double getVolumeAtendido() { return volumeAtendido; }
    public void setVolumeAtendido(Double volumeAtendido) { this.volumeAtendido = volumeAtendido; }

    public Double getPercentualCompatibilidade() { return percentualCompatibilidade; }
    public void setPercentualCompatibilidade(Double percentualCompatibilidade) { this.percentualCompatibilidade = percentualCompatibilidade; }

    public StatusMatching getStatus() { return status; }
    public void setStatus(StatusMatching status) { this.status = status; }

    public LocalDateTime getDataConexao() { return dataConexao; }
    public void setDataConexao(LocalDateTime dataConexao) { this.dataConexao = dataConexao; }
}
