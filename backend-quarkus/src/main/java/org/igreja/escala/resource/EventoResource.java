package org.igreja.escala.resource;

import jakarta.annotation.security.PermitAll;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import io.quarkus.security.identity.SecurityIdentity;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.igreja.escala.dto.AlterarVisibilidadeRequest;
import org.igreja.escala.dto.EventoRequest;
import org.igreja.escala.dto.EventoResponse;
import org.igreja.escala.service.EventoService;

import java.util.List;

@Path("/api/eventos")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Eventos", description = "Cultos e programações da igreja")
public class EventoResource {

    @Inject
    EventoService eventoService;

    @Inject
    SecurityIdentity identity;

    @GET
    @PermitAll
    @Operation(summary = "Listar eventos ordenados por data (eventos ocultos só para ADMIN/LIDER)")
    public List<EventoResponse> listar() {
        return eventoService.listar(isGestor());
    }

    @GET
    @Path("/{id}")
    @PermitAll
    @Operation(summary = "Buscar evento por ID")
    public EventoResponse buscarPorId(@PathParam("id") Long id) {
        return eventoService.buscarPorId(id, isGestor());
    }

    @POST
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Criar novo evento/culto")
    public Response criar(@Valid EventoRequest request) {
        EventoResponse criado = eventoService.criar(request);
        return Response.status(Response.Status.CREATED).entity(criado).build();
    }

    @PUT
    @Path("/{id}")
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Atualizar evento/culto")
    public EventoResponse atualizar(@PathParam("id") Long id, @Valid EventoRequest request) {
        return eventoService.atualizar(id, request);
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed("ADMIN")
    @Operation(summary = "Excluir evento/culto")
    public Response excluir(@PathParam("id") Long id) {
        eventoService.excluir(id);
        return Response.noContent().build();
    }

    @PATCH
    @Path("/{id}/visibilidade")
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Ocultar ou exibir o evento para os voluntários e para a inscrição pública")
    public EventoResponse alterarVisibilidade(@PathParam("id") Long id, @Valid AlterarVisibilidadeRequest request) {
        return eventoService.alterarVisibilidade(id, request.visivel());
    }

    private boolean isGestor() {
        return identity.hasRole("ADMIN") || identity.hasRole("LIDER");
    }
}
