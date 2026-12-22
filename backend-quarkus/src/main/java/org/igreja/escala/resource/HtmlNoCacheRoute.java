package org.igreja.escala.resource;

import io.vertx.ext.web.Router;
import jakarta.enterprise.event.Observes;

/**
 * Impede que o navegador reutilize um index.html antigo do cache, que aponta
 * para bundles JS com hash já removidos do servidor após um novo deploy.
 * Atua no nível do Vert.x para cobrir também as rotas estáticas do Quinoa.
 */
public class HtmlNoCacheRoute {

    void init(@Observes Router router) {
        router.route().order(-1000).handler(ctx -> {
            ctx.addHeadersEndHandler(v -> {
                String contentType = ctx.response().headers().get("Content-Type");
                String path = ctx.request().path();
                boolean ehPwa = path.endsWith("/sw.js") || path.endsWith(".webmanifest");
                if (ehPwa || (contentType != null && contentType.startsWith("text/html"))) {
                    ctx.response().putHeader("Cache-Control", "no-cache");
                }
            });
            ctx.next();
        });
    }
}
