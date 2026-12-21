package org.igreja.escala.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.igreja.escala.dto.VoluntarioRequest;
import org.igreja.escala.dto.VoluntarioResponse;
import org.igreja.escala.dto.VoluntarioSugestaoPublica;
import org.igreja.escala.entity.Voluntario;
import org.igreja.escala.exception.RecursoNaoEncontradoException;
import org.igreja.escala.exception.RegraNegocioException;
import org.igreja.escala.repository.VoluntarioRepository;

import java.util.List;

@ApplicationScoped
public class VoluntarioService {

    @Inject
    VoluntarioRepository voluntarioRepository;

    public List<VoluntarioResponse> listar(Boolean apenasAtivos) {
        return voluntarioRepository.findByFiltro(apenasAtivos).stream()
            .map(VoluntarioResponse::fromEntity)
            .toList();
    }

    public List<VoluntarioSugestaoPublica> buscarPublico(String nome) {
        if (nome == null || nome.trim().length() < 3) {
            return List.of();
        }
        String termo = nome.trim().toLowerCase();
        return voluntarioRepository.find("ativo = true and lower(nome) like ?1 order by nome", "%" + termo + "%")
            .page(0, 5)
            .list()
            .stream()
            .map(v -> new VoluntarioSugestaoPublica(v.getNome(), mascararTelefone(v.getTelefone())))
            .toList();
    }

    static String mascararTelefone(String telefone) {
        if (telefone == null) {
            return null;
        }
        String digitos = telefone.replaceAll("\\D", "");
        if (digitos.length() < 4) {
            return "****";
        }
        String ultimos = digitos.substring(digitos.length() - 4);
        return "(**) *****-" + ultimos;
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

        return VoluntarioResponse.fromEntity(voluntario);
    }

    @Transactional
    public void desativar(Long id) {
        Voluntario voluntario = voluntarioRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Voluntário não encontrado."));
        voluntario.setAtivo(false);
    }
}
