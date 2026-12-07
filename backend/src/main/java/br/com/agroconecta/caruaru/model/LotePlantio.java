package br.com.agroconecta.caruaru.model;

import br.com.agroconecta.caruaru.model.enums.StatusLotePlantio;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDate;

@Entity
@Table(name = "lotes_plantio")
public class LotePlantio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "produtor_id", nullable = false)
    private Long produtorId;

    @Column(name = "cultura_id", nullable = false)
    private Long culturaId;

    @Column(name = "nome_lote", nullable = false, length = 120)
    private String nomeLote;

    @Column(name = "data_plantio", nullable = false)
    private LocalDate dataPlantio;

    @Column(name = "data_estimada_colheita", nullable = false)
    private LocalDate dataEstimadaColheita;

    @Column(name = "volume_estimado", nullable = false)
    private Double volumeEstimado;

    @Column(name = "volume_disponivel", nullable = false)
    private Double volumeDisponivel;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatusLotePlantio status = StatusLotePlantio.EM_CRESCIMENTO;

    public LotePlantio() {
    }

    public boolean estaDisponivelParaConexao() {
        boolean statusAtivo = status == StatusLotePlantio.EM_CRESCIMENTO
                || status == StatusLotePlantio.PRONTO_PARA_COLHEITA;
        return statusAtivo && volumeDisponivel != null && volumeDisponivel > 0;
    }

    public void reservarVolume(double volume) {
        if (!estaDisponivelParaConexao()) {
            throw new IllegalStateException("O lote de plantio não está disponível para comercialização.");
        }
        if (volume <= 0) {
            throw new IllegalArgumentException("O volume a reservar deve ser maior que zero.");
        }
        if (volume > this.volumeDisponivel) {
            throw new IllegalStateException("Volume solicitado excede o volume disponível no lote.");
        }
        this.volumeDisponivel = this.volumeDisponivel - volume;
        if (this.volumeDisponivel == 0.0) {
            this.status = StatusLotePlantio.COMERCIALIZADO;
        }
    }

    public void devolverVolume(double volume) {
        if (volume <= 0) {
            throw new IllegalArgumentException("O volume a devolver deve ser maior que zero.");
        }
        this.volumeDisponivel = Math.min(this.volumeEstimado, this.volumeDisponivel + volume);
        if (this.status == StatusLotePlantio.COMERCIALIZADO && this.volumeDisponivel > 0) {
            this.status = (dataEstimadaColheita != null && !dataEstimadaColheita.isAfter(LocalDate.now()))
                    ? StatusLotePlantio.PRONTO_PARA_COLHEITA
                    : StatusLotePlantio.EM_CRESCIMENTO;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getProdutorId() { return produtorId; }
    public void setProdutorId(Long produtorId) { this.produtorId = produtorId; }

    public Long getCulturaId() { return culturaId; }
    public void setCulturaId(Long culturaId) { this.culturaId = culturaId; }

    public String getNomeLote() { return nomeLote; }
    public void setNomeLote(String nomeLote) { this.nomeLote = nomeLote; }

    public LocalDate getDataPlantio() { return dataPlantio; }
    public void setDataPlantio(LocalDate dataPlantio) { this.dataPlantio = dataPlantio; }

    public LocalDate getDataEstimadaColheita() { return dataEstimadaColheita; }
    public void setDataEstimadaColheita(LocalDate dataEstimadaColheita) { this.dataEstimadaColheita = dataEstimadaColheita; }

    public Double getVolumeEstimado() { return volumeEstimado; }
    public void setVolumeEstimado(Double volumeEstimado) { this.volumeEstimado = volumeEstimado; }

    public Double getVolumeDisponivel() { return volumeDisponivel; }
    public void setVolumeDisponivel(Double volumeDisponivel) { this.volumeDisponivel = volumeDisponivel; }

    public StatusLotePlantio getStatus() { return status; }
    public void setStatus(StatusLotePlantio status) { this.status = status; }
}
