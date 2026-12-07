package br.com.agroconecta.caruaru.service;

import br.com.agroconecta.caruaru.dto.NovaCulturaRequest;
import br.com.agroconecta.caruaru.model.CulturaCatalogo;
import br.com.agroconecta.caruaru.repository.CulturaCatalogoRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class CulturaCatalogoService {

    private final CulturaCatalogoRepository culturaRepository;

    public CulturaCatalogoService(CulturaCatalogoRepository culturaRepository) {
        this.culturaRepository = culturaRepository;
    }

    public CulturaCatalogo cadastrar(NovaCulturaRequest request) {
        if (culturaRepository.existsByNomeIgnoreCase(request.nome().trim())) {
            throw new IllegalArgumentException("Já existe uma cultura cadastrada com esse nome.");
        }
        if (request.cicloMedioDias() == null || request.cicloMedioDias() <= 0) {
            throw new IllegalArgumentException("O ciclo médio em dias deve ser maior que zero.");
        }

        CulturaCatalogo cultura = new CulturaCatalogo();
        cultura.setNome(request.nome().trim());
        cultura.setCicloMedioDias(request.cicloMedioDias());
        cultura.setUnidadeMedida(request.unidadeMedida().trim());
        cultura.setIconeIdentificador(request.iconeIdentificador());
        return culturaRepository.save(cultura);
    }

    public List<CulturaCatalogo> listar() {
        return listar(null);
    }

    public List<CulturaCatalogo> listar(String nome) {
        if (nome == null || nome.isBlank()) {
            return culturaRepository.findAll();
        }
        return culturaRepository.findByNomeContainingIgnoreCase(nome.trim());
    }

    public CulturaCatalogo buscarPorId(Long id) {
        return culturaRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Cultura não encontrada para o id: " + id));
    }

    public void remover(Long id) {
        if (!culturaRepository.existsById(id)) {
            throw new NoSuchElementException("Cultura não encontrada para o id: " + id);
        }
        culturaRepository.deleteById(id);
    }
}
