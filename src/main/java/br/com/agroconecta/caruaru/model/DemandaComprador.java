package br.com.agroconecta.caruaru.model;

import br.com.agroconecta.caruaru.model.enums.StatusDemanda;
import br.com.agroconecta.caruaru.model.enums.TipoDemanda;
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
@Table(name = "demandas_compradores")
public class DemandaComprador {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "comprador_id", nullable = false)
    private Long compradorId;

    @Column(name = "cultura_id", nullable = false)
    private Long culturaId;

    @Column(name = "volume_necessario", nullable = false)
    private Double volumeNecessario;

    @Column(name = "volume_atendido", nullable = false)
    private Double volumeAtendido = 0.0;

    @Column(name = "data_limite_entrega", nullable = false)
    private LocalDate dataLimiteEntrega;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_demanda", nullable = false, length = 30)
    private TipoDemanda tipoDemanda;

    @Column(name = "titulo_edital", length = 150)
    private String tituloEdital;

    @Column(length = 500)
    private String observacoes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private StatusDemanda status = StatusDemanda.ABERTA;

    public DemandaComprador() {
    }

    public boolean estaAbertaParaAtendimento() {
        return status == StatusDemanda.ABERTA || status == StatusDemanda.PARCIALMENTE_ATENDIDA;
    }

    public double getVolumeRestante() {
        double atendido = volumeAtendido != null ? volumeAtendido : 0.0;
        return Math.max(0.0, volumeNecessario - atendido);
    }

    public void registrarAtendimento(double volume) {
        if (!estaAbertaParaAtendimento()) {
            throw new IllegalStateException("A demanda não está aberta para novos atendimentos.");
        }
        if (volume <= 0) {
            throw new IllegalArgumentException("O volume atendido deve ser maior que zero.");
        }
        if (volume > getVolumeRestante()) {
            throw new IllegalStateException("Volume solicitado excede o volume restante da demanda.");
        }
        this.volumeAtendido = (this.volumeAtendido != null ? this.volumeAtendido : 0.0) + volume;
        if (this.volumeAtendido >= this.volumeNecessario) {
            this.status = StatusDemanda.ATENDIDA;
        } else {
            this.status = StatusDemanda.PARCIALMENTE_ATENDIDA;
        }
    }

    public void estornarAtendimento(double volume) {
        if (volume <= 0) {
            throw new IllegalArgumentException("O volume a estornar deve ser maior que zero.");
        }
        double atual = this.volumeAtendido != null ? this.volumeAtendido : 0.0;
        this.volumeAtendido = Math.max(0.0, atual - volume);
        if (this.volumeAtendido == 0.0) {
            this.status = StatusDemanda.ABERTA;
        } else if (this.volumeAtendido < this.volumeNecessario) {
            this.status = StatusDemanda.PARCIALMENTE_ATENDIDA;
        }
    }

    public void encerrar() {
        if (status == StatusDemanda.ATENDIDA || status == StatusDemanda.ENCERRADA) {
            throw new IllegalStateException("Não é possível encerrar uma demanda com status " + status + ".");
        }
        this.status = StatusDemanda.ENCERRADA;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getCompradorId() { return compradorId; }
    public void setCompradorId(Long compradorId) { this.compradorId = compradorId; }

    public Long getCulturaId() { return culturaId; }
    public void setCulturaId(Long culturaId) { this.culturaId = culturaId; }

    public Double getVolumeNecessario() { return volumeNecessario; }
    public void setVolumeNecessario(Double volumeNecessario) { this.volumeNecessario = volumeNecessario; }

    public Double getVolumeAtendido() { return volumeAtendido; }
    public void setVolumeAtendido(Double volumeAtendido) { this.volumeAtendido = volumeAtendido; }

    public LocalDate getDataLimiteEntrega() { return dataLimiteEntrega; }
    public void setDataLimiteEntrega(LocalDate dataLimiteEntrega) { this.dataLimiteEntrega = dataLimiteEntrega; }

    public TipoDemanda getTipoDemanda() { return tipoDemanda; }
    public void setTipoDemanda(TipoDemanda tipoDemanda) { this.tipoDemanda = tipoDemanda; }

    public String getTituloEdital() { return tituloEdital; }
    public void setTituloEdital(String tituloEdital) { this.tituloEdital = tituloEdital; }

    public String getObservacoes() { return observacoes; }
    public void setObservacoes(String observacoes) { this.observacoes = observacoes; }

    public StatusDemanda getStatus() { return status; }
    public void setStatus(StatusDemanda status) { this.status = status; }
}
