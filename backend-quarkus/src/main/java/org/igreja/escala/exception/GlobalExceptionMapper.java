package org.igreja.escala.exception;

import io.quarkus.security.ForbiddenException;
import io.quarkus.security.UnauthorizedException;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.igreja.escala.dto.ErroApiResponse;
import org.jboss.logging.Logger;
import org.jboss.resteasy.reactive.server.ServerExceptionMapper;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

@ApplicationScoped
public class GlobalExceptionMapper {

    private static final Logger LOG = Logger.getLogger(GlobalExceptionMapper.class);

    @ServerExceptionMapper
    public Response handleRegraNegocio(RegraNegocioException ex) {
        return buildResponse(Response.Status.BAD_REQUEST, "Regra de Negócio", ex.getMessage());
    }

    @ServerExceptionMapper
    public Response handleNaoEncontrado(RecursoNaoEncontradoException ex) {
        return buildResponse(Response.Status.NOT_FOUND, "Recurso Não Encontrado", ex.getMessage());
    }

    @ServerExceptionMapper
    public Response handleAcessoNegado(AcessoNegadoException ex) {
        return buildResponse(Response.Status.FORBIDDEN, "Acesso Negado", ex.getMessage());
    }

    @ServerExceptionMapper
    public Response handleForbidden(ForbiddenException ex) {
        return buildResponse(Response.Status.FORBIDDEN, "Acesso Negado", "Você não possui permissão para executar esta operação.");
    }

    @ServerExceptionMapper
    public Response handleUnauthorized(UnauthorizedException ex) {
        return buildResponse(Response.Status.UNAUTHORIZED, "Não Autorizado", "Autenticação obrigatória ou token expirado.");
    }

    @ServerExceptionMapper
    public Response handleConstraintViolation(ConstraintViolationException ex) {
        String detalhes = ex.getConstraintViolations().stream()
            .map(ConstraintViolation::getMessage)
            .collect(Collectors.joining("; "));
        return buildResponse(Response.Status.BAD_REQUEST, "Erro de Validação", detalhes);
    }

    @ServerExceptionMapper
    public Response handleUnexpected(Exception ex) {
        if (ex instanceof WebApplicationException webEx && webEx.getResponse() != null) {
            return webEx.getResponse();
        }
        LOG.error("Erro inesperado na requisição", ex);
        return buildResponse(Response.Status.INTERNAL_SERVER_ERROR, "Erro Interno", "Ocorreu um erro inesperado ao processar a solicitação.");
    }

    private Response buildResponse(Response.Status status, String erro, String mensagem) {
        ErroApiResponse body = new ErroApiResponse(
            status.getStatusCode(),
            erro,
            mensagem,
            LocalDateTime.now()
        );
        return Response.status(status)
            .type(MediaType.APPLICATION_JSON)
            .entity(body)
            .build();
    }
}
