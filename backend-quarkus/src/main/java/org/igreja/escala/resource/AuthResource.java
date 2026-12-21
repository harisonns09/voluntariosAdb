package org.igreja.escala.resource;

import jakarta.annotation.security.PermitAll;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.igreja.escala.dto.AtualizarStatusUsuarioRequest;
import org.igreja.escala.dto.CadastroRequest;
import org.igreja.escala.dto.LoginRequest;
import org.igreja.escala.dto.LoginResponse;
import org.igreja.escala.dto.RegistrarUsuarioRequest;
import org.igreja.escala.dto.UsuarioResponse;
import org.igreja.escala.service.AuthService;

import java.util.List;

@Path("/api/auth")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Autenticação e Usuários", description = "Login JWT e gestão de contas de acesso")
public class AuthResource {

    @Inject
    AuthService authService;

    @POST
    @Path("/login")
    @PermitAll
    @Operation(summary = "Autenticar usuário e gerar token JWT")
    public Response login(@Valid LoginRequest request) {
        LoginResponse response = authService.autenticar(request);
        return Response.ok(response).build();
    }

    @POST
    @Path("/cadastro")
    @PermitAll
    @Operation(summary = "Cadastro público de voluntário com login por telefone")
    public Response cadastrar(@Valid CadastroRequest request) {
        UsuarioResponse criado = authService.cadastrar(request);
        return Response.status(Response.Status.CREATED).entity(criado).build();
    }

    @POST
    @Path("/registrar")
    @RolesAllowed("ADMIN")
    @Operation(summary = "Registrar novo usuário com perfil e vínculo opcional a voluntário")
    public Response registrar(@Valid RegistrarUsuarioRequest request) {
        UsuarioResponse criado = authService.registrar(request);
        return Response.status(Response.Status.CREATED).entity(criado).build();
    }

    @GET
    @Path("/usuarios")
    @RolesAllowed("ADMIN")
    @Operation(summary = "Listar todos os usuários cadastrados")
    public List<UsuarioResponse> listarUsuarios() {
        return authService.listarUsuarios();
    }

    @PATCH
    @Path("/usuarios/{id}/status")
    @RolesAllowed("ADMIN")
    @Operation(summary = "Ativar ou desativar um usuário")
    public UsuarioResponse atualizarStatus(@PathParam("id") Long id, @Valid AtualizarStatusUsuarioRequest request) {
        return authService.atualizarStatus(id, request);
    }
}
