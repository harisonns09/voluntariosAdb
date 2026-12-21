package org.igreja.escala.service;

import io.quarkus.elytron.security.common.BcryptUtil;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.igreja.escala.dto.AtualizarStatusUsuarioRequest;
import org.igreja.escala.dto.CadastroRequest;
import org.igreja.escala.dto.LoginRequest;
import org.igreja.escala.dto.LoginResponse;
import org.igreja.escala.dto.RegistrarUsuarioRequest;
import org.igreja.escala.dto.UsuarioResponse;
import org.igreja.escala.entity.Usuario;
import org.igreja.escala.entity.Voluntario;
import org.igreja.escala.enums.PerfilUsuario;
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
        String telefone = normalizarTelefone(request.telefone());
        Usuario usuario = usuarioRepository.findByTelefone(telefone)
            .orElseThrow(() -> new RegraNegocioException("Telefone ou senha inválidos."));

        if (!usuario.isAtivo()) {
            throw new RegraNegocioException("Esta conta de usuário está inativa. Contate o administrador.");
        }

        if (!BcryptUtil.matches(request.senha(), usuario.getSenhaHash())) {
            throw new RegraNegocioException("Telefone ou senha inválidos.");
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
    public UsuarioResponse cadastrar(CadastroRequest request) {
        String emailNormalizado = request.email().trim().toLowerCase();
        String telefone = normalizarTelefone(request.telefone());

        if (usuarioRepository.findByEmail(emailNormalizado).isPresent()) {
            throw new RegraNegocioException("Já existe um usuário cadastrado com este e-mail.");
        }
        if (usuarioRepository.findByTelefone(telefone).isPresent()) {
            throw new RegraNegocioException("Já existe um usuário cadastrado com este telefone.");
        }

        Voluntario voluntario = voluntarioRepository.find("lower(email) = lower(?1)", emailNormalizado)
            .firstResultOptional()
            .orElse(null);

        if (voluntario != null && usuarioRepository.existsByVoluntarioId(voluntario.getId())) {
            throw new RegraNegocioException("Este voluntário já está vinculado a outra conta de usuário.");
        }

        if (voluntario == null) {
            voluntario = new Voluntario();
            voluntario.setNome(request.nome().trim());
            voluntario.setTelefone(telefone);
            voluntario.setEmail(emailNormalizado);
            voluntario.setAtivo(true);
            voluntarioRepository.persist(voluntario);
        }

        Usuario novoUsuario = new Usuario();
        novoUsuario.setEmail(emailNormalizado);
        novoUsuario.setTelefone(telefone);
        novoUsuario.setSenhaHash(BcryptUtil.bcryptHash(request.senha()));
        novoUsuario.setPerfil(PerfilUsuario.VOLUNTARIO);
        novoUsuario.setAtivo(true);
        novoUsuario.setVoluntario(voluntario);

        usuarioRepository.persist(novoUsuario);
        return UsuarioResponse.fromEntity(novoUsuario);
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
        if (voluntario != null) {
            String telefoneVoluntario = normalizarTelefone(voluntario.getTelefone());
            if (!telefoneVoluntario.isBlank() && usuarioRepository.findByTelefone(telefoneVoluntario).isEmpty()) {
                novoUsuario.setTelefone(telefoneVoluntario);
            }
        }

        usuarioRepository.persist(novoUsuario);
        return UsuarioResponse.fromEntity(novoUsuario);
    }

    private static String normalizarTelefone(String telefone) {
        return telefone == null ? "" : telefone.replaceAll("\\D", "");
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
