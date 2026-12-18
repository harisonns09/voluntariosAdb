package org.igreja.escala.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.igreja.escala.dto.AreaRequest;
import org.igreja.escala.dto.AreaResponse;
import org.igreja.escala.entity.Area;
import org.igreja.escala.exception.RecursoNaoEncontradoException;
import org.igreja.escala.exception.RegraNegocioException;
import org.igreja.escala.repository.AreaRepository;

import java.util.List;

@ApplicationScoped
public class AreaService {

    @Inject
    AreaRepository areaRepository;

    public List<AreaResponse> listar(Boolean apenasAtivas) {
        List<Area> areas = Boolean.TRUE.equals(apenasAtivas)
            ? areaRepository.listAtivasOrdenadas()
            : areaRepository.listTodasOrdenadas();
        return areas.stream().map(AreaResponse::fromEntity).toList();
    }

    public AreaResponse buscarPorId(Long id) {
        Area area = areaRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Área não encontrada."));
        return AreaResponse.fromEntity(area);
    }

    @Transactional
    public AreaResponse criar(AreaRequest request) {
        String nome = request.nome().trim();
        if (areaRepository.findByNomeIgnoreCase(nome).isPresent()) {
            throw new RegraNegocioException("Já existe uma área cadastrada com o nome informado.");
        }

        Area area = new Area();
        area.setNome(nome);
        area.setDescricao(request.descricao() != null ? request.descricao().trim() : null);
        area.setVagasPadraoPorEvento(request.vagasPadraoPorEvento());
        area.setAtivo(request.ativo() == null || request.ativo());

        areaRepository.persist(area);
        return AreaResponse.fromEntity(area);
    }

    @Transactional
    public AreaResponse atualizar(Long id, AreaRequest request) {
        Area area = areaRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Área não encontrada."));

        String nome = request.nome().trim();
        areaRepository.findByNomeIgnoreCase(nome).ifPresent(existente -> {
            if (!existente.getId().equals(id)) {
                throw new RegraNegocioException("Já existe outra área cadastrada com o nome informado.");
            }
        });

        area.setNome(nome);
        area.setDescricao(request.descricao() != null ? request.descricao().trim() : null);
        area.setVagasPadraoPorEvento(request.vagasPadraoPorEvento());
        if (request.ativo() != null) {
            area.setAtivo(request.ativo());
        }

        return AreaResponse.fromEntity(area);
    }

    @Transactional
    public void desativar(Long id) {
        Area area = areaRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Área não encontrada."));
        area.setAtivo(false);
    }
}
