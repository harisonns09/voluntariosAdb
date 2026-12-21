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
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.eclipse.microprofile.openapi.annotations.Operation;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.igreja.escala.dto.AutoEscalarRequest;
import org.igreja.escala.dto.EscalaCreateRequest;
import org.igreja.escala.dto.EscalaPublicaRequest;
import org.igreja.escala.dto.EscalaResponse;
import org.igreja.escala.dto.EscalaSubstituirRequest;
import org.igreja.escala.dto.SugestaoEscalaResponse;
import org.igreja.escala.service.EscalaService;

import java.util.List;

@Path("/api/escalas")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@Tag(name = "Escalas", description = "Alocação, auto-escalação, rodízio automático, confirmações, substituições e resumo WhatsApp")
public class EscalaResource {

    @Inject
    EscalaService escalaService;

    @Inject
    JsonWebToken jwt;

    @GET
    @Path("/minhas")
    @RolesAllowed({"ADMIN", "LIDER", "VOLUNTARIO"})
    @Operation(summary = "Listar escalas do voluntário autenticado")
    public List<EscalaResponse> listarMinhas() {
        return escalaService.listarMinhasEscalas(jwt);
    }

    @GET
    @Path("/evento/{eventoId}")
    @PermitAll
    @Operation(summary = "Listar todas as alocações de um evento")
    public List<EscalaResponse> listarPorEvento(@PathParam("eventoId") Long eventoId) {
        return escalaService.listarPorEvento(eventoId);
    }

    @POST
    @Path("/publica")
    @PermitAll
    @Operation(summary = "Permite que um visitante sem login se escale informando nome e telefone")
    public Response escalarPublico(@Valid EscalaPublicaRequest request) {
        EscalaResponse criada = escalaService.escalarPublico(request);
        return Response.status(Response.Status.CREATED).entity(criada).build();
    }

    @POST
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Escalar voluntário manualmente em uma área de um evento")
    public Response criar(@Valid EscalaCreateRequest request) {
        EscalaResponse criada = escalaService.criarAlocacao(request);
        return Response.status(Response.Status.CREATED).entity(criada).build();
    }

    @POST
    @Path("/auto-escalar")
    @RolesAllowed({"ADMIN", "LIDER", "VOLUNTARIO"})
    @Operation(summary = "Permite que o voluntário autenticado se escale em uma vaga aberta de um culto")
    public Response autoEscalar(@Valid AutoEscalarRequest request) {
        EscalaResponse criada = escalaService.autoEscalar(request, jwt);
        return Response.status(Response.Status.CREATED).entity(criada).build();
    }

    @POST
    @Path("/evento/{eventoId}/sugerir")
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Gerar e aplicar sugestão automática de escala por rodízio justo")
    public SugestaoEscalaResponse gerarSugestao(@PathParam("eventoId") Long eventoId) {
        return escalaService.gerarSugestaoAutomatica(eventoId);
    }

    @PATCH
    @Path("/{id}/confirmar")
    @RolesAllowed({"ADMIN", "LIDER", "VOLUNTARIO"})
    @Operation(summary = "Confirmar presença em uma alocação de escala")
    public EscalaResponse confirmar(@PathParam("id") Long id) {
        return escalaService.confirmar(id, jwt);
    }

    @PATCH
    @Path("/{id}/recusar")
    @RolesAllowed({"ADMIN", "LIDER", "VOLUNTARIO"})
    @Operation(summary = "Recusar alocação de escala")
    public EscalaResponse recusar(@PathParam("id") Long id) {
        return escalaService.recusar(id, jwt);
    }

    @PATCH
    @Path("/{id}/substituir")
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Registrar substituição por outro voluntário apto")
    public EscalaResponse substituir(@PathParam("id") Long id, @Valid EscalaSubstituirRequest request) {
        return escalaService.substituir(id, request);
    }

    @DELETE
    @Path("/{id}")
    @RolesAllowed({"ADMIN", "LIDER"})
    @Operation(summary = "Remover alocação de escala")
    public Response excluir(@PathParam("id") Long id) {
        escalaService.excluir(id);
        return Response.noContent().build();
    }

    @GET
    @Path("/evento/{eventoId}/texto-whatsapp")
    @RolesAllowed({"ADMIN", "LIDER"})
    @Produces(MediaType.TEXT_PLAIN + ";charset=UTF-8")
    @Operation(summary = "Gerar resumo da escala formatado para WhatsApp")
    public Response gerarTextoWhatsApp(@PathParam("eventoId") Long eventoId) {
        String texto = escalaService.gerarResumoWhatsApp(eventoId);
        return Response.ok(texto, MediaType.TEXT_PLAIN + ";charset=UTF-8").build();
    }
}
