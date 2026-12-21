package org.igreja.escala.resource;

import jakarta.annotation.security.PermitAll;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.igreja.escala.dto.VoluntarioRequest;
import org.igreja.escala.dto.VoluntarioResponse;
import org.igreja.escala.dto.VoluntarioSugestaoPublica;
import org.igreja.escala.service.VoluntarioService;

import java.util.List;

@Path("/api/voluntarios")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Voluntários", description = "Cadastro de voluntários e vínculo com áreas aptas")
public class VoluntarioResource {

    @Inject
    VoluntarioService voluntarioService;

    @Inject
    JsonWebToken jwt;

    @GET
    @Path("/me")
    @RolesAllowed({"ADMIN", "LIDER", "VOLUNTARIO"})
    @Operation(summary = "Buscar dados e áreas aptas do voluntário autenticado")
    public Response buscarMeuPerfil() {
        Object claim = jwt.getClaim("voluntarioId");
        if (claim == null) {
            return Response.noContent().build();
        }
        Long voluntarioId = Long.valueOf(claim.toString());
        return Response.ok(voluntarioService.buscarPorId(voluntarioId)).build();
    }

    @GET
    @Path("/publico/busca")
    @PermitAll
    @Operation(summary = "Sugerir voluntários cadastrados por nome (telefone mascarado) para o formulário público")
    public List<VoluntarioSugestaoPublica> buscarPublico(@QueryParam("nome") String nome) {
        return voluntarioService.buscarPublico(nome);
    }

    @GET
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Listar voluntários com filtro opcional por status")
    public List<VoluntarioResponse> listar(
        @QueryParam("apenasAtivos") Boolean apenasAtivos
    ) {
        return voluntarioService.listar(apenasAtivos);
    }

    @GET
    @Path("/{id}")
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Buscar voluntário por ID")
    public VoluntarioResponse buscarPorId(@PathParam("id") Long id) {
        return voluntarioService.buscarPorId(id);
    }

    @POST
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Cadastrar novo voluntário")
    public Response criar(@Valid VoluntarioRequest request) {
        VoluntarioResponse criado = voluntarioService.criar(request);
        return Response.status(Response.Status.CREATED).entity(criado).build();
    }

    @PUT
    @Path("/{id}")
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Atualizar dados e áreas aptas de um voluntário")
    public VoluntarioResponse atualizar(@PathParam("id") Long id, @Valid VoluntarioRequest request) {
        return voluntarioService.atualizar(id, request);
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Desativar voluntário")
    public Response desativar(@PathParam("id") Long id) {
        voluntarioService.desativar(id);
        return Response.noContent().build();
    }
}
