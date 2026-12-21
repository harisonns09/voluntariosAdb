package org.igreja.escala.resource;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.io.IOException;
import java.io.InputStream;

/**
 * Fallback de SPA para deep links (ex.: /eventos) em produção, onde o Quinoa
 * não reescreve rotas do React para o index.html.
 */
@Path("/")
public class SpaFallbackResource {

    private static final String INDEX = "META-INF/resources/index.html";

    @GET
    @Path("{path:.*}")
    @Produces(MediaType.TEXT_HTML)
    public Response index(@PathParam("path") String path, @HeaderParam("Accept") String accept) {
        boolean ehRotaDeBackend = path.startsWith("api/") || path.startsWith("q/") || path.startsWith("assets/");
        boolean pedidoHtml = accept != null && accept.contains(MediaType.TEXT_HTML);
        if (ehRotaDeBackend || !pedidoHtml) {
            throw new NotFoundException();
        }
        try (InputStream in = Thread.currentThread().getContextClassLoader().getResourceAsStream(INDEX)) {
            if (in == null) {
                throw new NotFoundException();
            }
            return Response.ok(in.readAllBytes(), MediaType.TEXT_HTML_TYPE).build();
        } catch (IOException e) {
            throw new NotFoundException();
        }
    }
}
