package org.igreja.escala.resource;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.igreja.escala.dto.IndisponibilidadeRequest;
import org.igreja.escala.dto.IndisponibilidadeResponse;
import org.igreja.escala.service.IndisponibilidadeService;

import java.util.List;

@Path("/api/indisponibilidades")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Indisponibilidades", description = "Períodos em que voluntários não podem servir")
public class IndisponibilidadeResource {

    @Inject
    IndisponibilidadeService indisponibilidadeService;

    @Inject
    JsonWebToken jwt;

    @GET
    @RolesAllowed({"ADMIN", "LIDER", "VOLUNTARIO"})
    @Operation(summary = "Listar indisponibilidades (voluntário visualiza apenas as próprias)")
    public List<IndisponibilidadeResponse> listar(@QueryParam("voluntarioId") Long voluntarioId) {
        return indisponibilidadeService.listar(jwt, voluntarioId);
    }

    @POST
    @RolesAllowed({"ADMIN", "LIDER", "VOLUNTARIO"})
    @Operation(summary = "Cadastrar período de indisponibilidade")
    public Response criar(@Valid IndisponibilidadeRequest request) {
        IndisponibilidadeResponse criada = indisponibilidadeService.criar(request, jwt);
        return Response.status(Response.Status.CREATED).entity(criada).build();
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed({"ADMIN", "LIDER", "VOLUNTARIO"})
    @Operation(summary = "Remover período de indisponibilidade")
    public Response excluir(@PathParam("id") Long id) {
        indisponibilidadeService.excluir(id, jwt);
        return Response.noContent().build();
    }
}
