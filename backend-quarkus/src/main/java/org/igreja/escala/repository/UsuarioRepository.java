package org.igreja.escala.repository;

import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import org.igreja.escala.entity.Usuario;

import java.util.Optional;

@ApplicationScoped
public class UsuarioRepository implements PanacheRepository<Usuario> {

    public Optional<Usuario> findByEmail(String email) {
        return find("lower(email) = lower(?1)", email).firstResultOptional();
    }

    public Optional<Usuario> findByTelefone(String telefone) {
        return find("telefone", telefone).firstResultOptional();
    }

    public boolean existsByVoluntarioId(Long voluntarioId) {
        return count("voluntario.id = ?1", voluntarioId) > 0;
    }
}
