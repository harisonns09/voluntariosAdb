package org.igreja.escala.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.igreja.escala.dto.VoluntarioRequest;
import org.igreja.escala.dto.VoluntarioResponse;
import org.igreja.escala.entity.Area;
import org.igreja.escala.entity.Voluntario;
import org.igreja.escala.exception.RecursoNaoEncontradoException;
import org.igreja.escala.exception.RegraNegocioException;
import org.igreja.escala.repository.AreaRepository;
import org.igreja.escala.repository.VoluntarioRepository;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@ApplicationScoped
public class VoluntarioService {

    @Inject
    VoluntarioRepository voluntarioRepository;

    @Inject
    AreaRepository areaRepository;

    public List<VoluntarioResponse> listar(Long areaId, Boolean apenasAtivos) {
        return voluntarioRepository.findByFiltro(areaId, apenasAtivos).stream()
            .map(VoluntarioResponse::fromEntity)
            .toList();
    }

    public VoluntarioResponse buscarPorId(Long id) {
        Voluntario voluntario = voluntarioRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Voluntário não encontrado."));
        return VoluntarioResponse.fromEntity(voluntario);
    }

    @Transactional
    public VoluntarioResponse criar(VoluntarioRequest request) {
        String email = request.email().trim().toLowerCase();
        if (voluntarioRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw new RegraNegocioException("Já existe um voluntário cadastrado com este e-mail.");
        }

        Voluntario voluntario = new Voluntario();
        voluntario.setNome(request.nome().trim());
        voluntario.setTelefone(request.telefone().trim());
        voluntario.setEmail(email);
        voluntario.setAtivo(request.ativo() == null || request.ativo());
        voluntario.setAreasAptas(resolverAreas(request.areasIds()));

        voluntarioRepository.persist(voluntario);
        return VoluntarioResponse.fromEntity(voluntario);
    }

    @Transactional
    public VoluntarioResponse atualizar(Long id, VoluntarioRequest request) {
        Voluntario voluntario = voluntarioRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Voluntário não encontrado."));

        String email = request.email().trim().toLowerCase();
        voluntarioRepository.findByEmailIgnoreCase(email).ifPresent(existente -> {
            if (!existente.getId().equals(id)) {
                throw new RegraNegocioException("Já existe outro voluntário cadastrado com este e-mail.");
            }
        });

        voluntario.setNome(request.nome().trim());
        voluntario.setTelefone(request.telefone().trim());
        voluntario.setEmail(email);
        if (request.ativo() != null) {
            voluntario.setAtivo(request.ativo());
        }
        if (request.areasIds() != null) {
            voluntario.setAreasAptas(resolverAreas(request.areasIds()));
        }

        return VoluntarioResponse.fromEntity(voluntario);
    }

    @Transactional
    public void desativar(Long id) {
        Voluntario voluntario = voluntarioRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Voluntário não encontrado."));
        voluntario.setAtivo(false);
    }

    private Set<Area> resolverAreas(Set<Long> areasIds) {
        Set<Area> areas = new HashSet<>();
        if (areasIds == null || areasIds.isEmpty()) {
            return areas;
        }
        for (Long areaId : areasIds) {
            Area area = areaRepository.findByIdOptional(areaId)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Área não encontrada para ID: " + areaId));
            areas.add(area);
        }
        return areas;
    }
}
