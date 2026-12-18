package org.igreja.escala.resource;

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
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.igreja.escala.dto.AreaRequest;
import org.igreja.escala.dto.AreaResponse;
import org.igreja.escala.service.AreaService;

import java.util.List;

@Path("/api/areas")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Áreas / Ministérios", description = "Cadastro dinâmico de áreas e setores de serviço")
public class AreaResource {

    @Inject
    AreaService areaService;

    @GET
    @RolesAllowed({"ADMIN", "LIDER", "VOLUNTARIO"})
    @Operation(summary = "Listar áreas/ministérios")
    public List<AreaResponse> listar(@QueryParam("apenasAtivas") Boolean apenasAtivas) {
        return areaService.listar(apenasAtivas);
    }

    @GET
    @Path("/{id}")
    @RolesAllowed({"ADMIN", "LIDER", "VOLUNTARIO"})
    @Operation(summary = "Buscar área por ID")
    public AreaResponse buscarPorId(@PathParam("id") Long id) {
        return areaService.buscarPorId(id);
    }

    @POST
    @RolesAllowed("ADMIN")
    @Operation(summary = "Criar nova área/ministério")
    public Response criar(@Valid AreaRequest request) {
        AreaResponse criada = areaService.criar(request);
        return Response.status(Response.Status.CREATED).entity(criada).build();
    }

    @PUT
    @Path("/{id}")
    @RolesAllowed("ADMIN")
    @Operation(summary = "Atualizar área/ministério")
    public AreaResponse atualizar(@PathParam("id") Long id, @Valid AreaRequest request) {
        return areaService.atualizar(id, request);
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed("ADMIN")
    @Operation(summary = "Desativar área/ministério")
    public Response desativar(@PathParam("id") Long id) {
        areaService.desativar(id);
        return Response.noContent().build();
    }
}
