package org.igreja.escala.repository;

import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import org.igreja.escala.entity.Voluntario;

import java.util.List;
import java.util.Optional;

@ApplicationScoped
public class VoluntarioRepository implements PanacheRepository<Voluntario> {

    public Optional<Voluntario> findByEmailIgnoreCase(String email) {
        return find("lower(email) = lower(?1)", email).firstResultOptional();
    }

    public List<Voluntario> findAtivos() {
        return find("ativo = true order by nome").list();
    }

    public List<Voluntario> findByFiltro(Boolean apenasAtivos) {
        if (Boolean.TRUE.equals(apenasAtivos)) {
            return findAtivos();
        }
        return find("order by nome").list();
    }
}
