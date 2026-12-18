package org.igreja.escala.service;

import io.quarkus.elytron.security.common.BcryptUtil;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.igreja.escala.dto.AtualizarStatusUsuarioRequest;
import org.igreja.escala.dto.LoginRequest;
import org.igreja.escala.dto.LoginResponse;
import org.igreja.escala.dto.RegistrarUsuarioRequest;
import org.igreja.escala.dto.UsuarioResponse;
import org.igreja.escala.entity.Usuario;
import org.igreja.escala.entity.Voluntario;
import org.igreja.escala.exception.RecursoNaoEncontradoException;
import org.igreja.escala.exception.RegraNegocioException;
import org.igreja.escala.repository.UsuarioRepository;
import org.igreja.escala.repository.VoluntarioRepository;

import java.util.List;

@ApplicationScoped
public class AuthService {

    @Inject
    UsuarioRepository usuarioRepository;

    @Inject
    VoluntarioRepository voluntarioRepository;

    @Inject
    TokenService tokenService;

    public LoginResponse autenticar(LoginRequest request) {
        Usuario usuario = usuarioRepository.findByEmail(request.email().trim())
            .orElseThrow(() -> new RegraNegocioException("E-mail ou senha inválidos."));

        if (!usuario.isAtivo()) {
            throw new RegraNegocioException("Esta conta de usuário está inativa. Contate o administrador.");
        }

        if (!BcryptUtil.matches(request.senha(), usuario.getSenhaHash())) {
            throw new RegraNegocioException("E-mail ou senha inválidos.");
        }

        String token = tokenService.gerarToken(usuario);
        Long voluntarioId = usuario.getVoluntario() != null ? usuario.getVoluntario().getId() : null;

        return new LoginResponse(
            token,
            "Bearer",
            tokenService.getDurationSeconds(),
            usuario.getEmail(),
            usuario.getPerfil(),
            voluntarioId
        );
    }

    @Transactional
    public UsuarioResponse registrar(RegistrarUsuarioRequest request) {
        String emailNormalizado = request.email().trim().toLowerCase();
        if (usuarioRepository.findByEmail(emailNormalizado).isPresent()) {
            throw new RegraNegocioException("Já existe um usuário cadastrado com este e-mail.");
        }

        Voluntario voluntario = null;
        if (request.voluntarioId() != null) {
            voluntario = voluntarioRepository.findByIdOptional(request.voluntarioId())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Voluntário não encontrado para vínculo."));

            if (usuarioRepository.existsByVoluntarioId(voluntario.getId())) {
                throw new RegraNegocioException("Este voluntário já está vinculado a outra conta de usuário.");
            }
        }

        Usuario novoUsuario = new Usuario();
        novoUsuario.setEmail(emailNormalizado);
        novoUsuario.setSenhaHash(BcryptUtil.bcryptHash(request.senha()));
        novoUsuario.setPerfil(request.perfil());
        novoUsuario.setAtivo(true);
        novoUsuario.setVoluntario(voluntario);

        usuarioRepository.persist(novoUsuario);
        return UsuarioResponse.fromEntity(novoUsuario);
    }

    public List<UsuarioResponse> listarUsuarios() {
        return usuarioRepository.listAll().stream()
            .map(UsuarioResponse::fromEntity)
            .toList();
    }

    @Transactional
    public UsuarioResponse atualizarStatus(Long id, AtualizarStatusUsuarioRequest request) {
        Usuario usuario = usuarioRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));

        usuario.setAtivo(Boolean.TRUE.equals(request.ativo()));
        return UsuarioResponse.fromEntity(usuario);
    }
}
