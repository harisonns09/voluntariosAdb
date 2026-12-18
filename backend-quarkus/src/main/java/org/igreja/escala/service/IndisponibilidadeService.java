package org.igreja.escala.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.igreja.escala.dto.IndisponibilidadeRequest;
import org.igreja.escala.dto.IndisponibilidadeResponse;
import org.igreja.escala.entity.Indisponibilidade;
import org.igreja.escala.entity.Voluntario;
import org.igreja.escala.exception.AcessoNegadoException;
import org.igreja.escala.exception.RecursoNaoEncontradoException;
import org.igreja.escala.exception.RegraNegocioException;
import org.igreja.escala.repository.IndisponibilidadeRepository;
import org.igreja.escala.repository.VoluntarioRepository;

import java.util.List;

@ApplicationScoped
public class IndisponibilidadeService {

    @Inject
    IndisponibilidadeRepository indisponibilidadeRepository;

    @Inject
    VoluntarioRepository voluntarioRepository;

    public List<IndisponibilidadeResponse> listar(JsonWebToken jwt, Long filtroVoluntarioId) {
        boolean isGestor = jwt.getGroups().contains("ADMIN") || jwt.getGroups().contains("LIDER");
        Long voluntarioIdToken = extrairVoluntarioId(jwt);

        if (!isGestor) {
            if (voluntarioIdToken == null) {
                return List.of();
            }
            return indisponibilidadeRepository.findByVoluntarioId(voluntarioIdToken).stream()
                .map(IndisponibilidadeResponse::fromEntity)
                .toList();
        }

        if (filtroVoluntarioId != null) {
            return indisponibilidadeRepository.findByVoluntarioId(filtroVoluntarioId).stream()
                .map(IndisponibilidadeResponse::fromEntity)
                .toList();
        }

        if (voluntarioIdToken != null && !jwt.getGroups().contains("ADMIN")) {
            return indisponibilidadeRepository.findByVoluntarioId(voluntarioIdToken).stream()
                .map(IndisponibilidadeResponse::fromEntity)
                .toList();
        }

        return indisponibilidadeRepository.listTodasOrdenadas().stream()
            .map(IndisponibilidadeResponse::fromEntity)
            .toList();
    }

    @Transactional
    public IndisponibilidadeResponse criar(IndisponibilidadeRequest request, JsonWebToken jwt) {
        if (!request.dataFim().isAfter(request.dataInicio())) {
            throw new RegraNegocioException("A data/hora de término da indisponibilidade deve ser posterior ao início.");
        }

        boolean isGestor = jwt.getGroups().contains("ADMIN") || jwt.getGroups().contains("LIDER");
        Long voluntarioIdToken = extrairVoluntarioId(jwt);

        Long voluntarioAlvoId;
        if (!isGestor) {
            if (voluntarioIdToken == null) {
                throw new AcessoNegadoException("Seu usuário não possui vínculo com um cadastro de voluntário.");
            }
            if (request.voluntarioId() != null && !request.voluntarioId().equals(voluntarioIdToken)) {
                throw new AcessoNegadoException("Você só pode registrar indisponibilidades para o seu próprio perfil.");
            }
            voluntarioAlvoId = voluntarioIdToken;
        } else {
            voluntarioAlvoId = request.voluntarioId() != null ? request.voluntarioId() : voluntarioIdToken;
            if (voluntarioAlvoId == null) {
                throw new RegraNegocioException("Informe o voluntário para registrar a indisponibilidade.");
            }
        }

        Voluntario voluntario = voluntarioRepository.findByIdOptional(voluntarioAlvoId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Voluntário não encontrado."));

        Indisponibilidade entity = new Indisponibilidade();
        entity.setVoluntario(voluntario);
        entity.setDataInicio(request.dataInicio());
        entity.setDataFim(request.dataFim());
        entity.setMotivo(request.motivo().trim());

        indisponibilidadeRepository.persist(entity);
        return IndisponibilidadeResponse.fromEntity(entity);
    }

    @Transactional
    public void excluir(Long id, JsonWebToken jwt) {
        Indisponibilidade entity = indisponibilidadeRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Indisponibilidade não encontrada."));

        boolean isGestor = jwt.getGroups().contains("ADMIN") || jwt.getGroups().contains("LIDER");
        Long voluntarioIdToken = extrairVoluntarioId(jwt);

        if (!isGestor) {
            if (voluntarioIdToken == null || !entity.getVoluntario().getId().equals(voluntarioIdToken)) {
                throw new AcessoNegadoException("Você só pode excluir suas próprias indisponibilidades.");
            }
        }

        indisponibilidadeRepository.delete(entity);
    }

    private Long extrairVoluntarioId(JsonWebToken jwt) {
        Object claim = jwt.getClaim("voluntarioId");
        if (claim == null) {
            return null;
        }
        return Long.valueOf(claim.toString());
    }
}
