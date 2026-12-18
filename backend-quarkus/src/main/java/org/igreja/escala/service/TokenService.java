package org.igreja.escala.service;

import io.smallrye.jwt.build.Jwt;
import io.smallrye.jwt.build.JwtClaimsBuilder;
import jakarta.enterprise.context.ApplicationScoped;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.igreja.escala.entity.Usuario;

import java.time.Duration;
import java.util.Set;

@ApplicationScoped
public class TokenService {

    @ConfigProperty(name = "mp.jwt.verify.issuer")
    String issuer;

    @ConfigProperty(name = "app.jwt.duration-seconds", defaultValue = "28800")
    long durationSeconds;

    public String gerarToken(Usuario usuario) {
        JwtClaimsBuilder builder = Jwt.issuer(issuer)
            .upn(usuario.getEmail())
            .subject(usuario.getId().toString())
            .groups(Set.of(usuario.getPerfil().name()))
            .expiresIn(Duration.ofSeconds(durationSeconds));

        if (usuario.getVoluntario() != null) {
            builder.claim("voluntarioId", usuario.getVoluntario().getId());
        }

        return builder.sign();
    }

    public long getDurationSeconds() {
        return durationSeconds;
    }
}
