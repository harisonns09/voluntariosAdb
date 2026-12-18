package org.igreja.escala.config;

import jakarta.ws.rs.core.Application;
import org.eclipse.microprofile.openapi.annotations.OpenAPIDefinition;
import org.eclipse.microprofile.openapi.annotations.enums.SecuritySchemeType;
import org.eclipse.microprofile.openapi.annotations.info.Contact;
import org.eclipse.microprofile.openapi.annotations.info.Info;
import org.eclipse.microprofile.openapi.annotations.security.SecurityRequirement;
import org.eclipse.microprofile.openapi.annotations.security.SecurityScheme;

@OpenAPIDefinition(
    info = @Info(
        title = "ServirEscala API — Gestão de Escalas de Voluntários",
        version = "1.0.0",
        description = "API REST em Quarkus 3 com autenticação SmallRye JWT, migrações Flyway e controle de conflitos/rodízio justo.",
        contact = @Contact(name = "Equipe de Tecnologia da Igreja")
    ),
    security = @SecurityRequirement(name = "jwt")
)
@SecurityScheme(
    securitySchemeName = "jwt",
    type = SecuritySchemeType.HTTP,
    scheme = "bearer",
    bearerFormat = "JWT",
    description = "Informe o token obtido em POST /api/auth/login"
)
public class OpenApiConfig extends Application {
}
