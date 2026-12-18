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

    public List<Voluntario> findAtivosByAreaId(Long areaId) {
        return find("select distinct v from Voluntario v join v.areasAptas a where v.ativo = true and a.id = ?1 order by v.nome", areaId)
            .list();
    }

    public List<Voluntario> findByFiltro(Long areaId, Boolean apenasAtivos) {
        if (areaId != null && Boolean.TRUE.equals(apenasAtivos)) {
            return findAtivosByAreaId(areaId);
        }
        if (areaId != null) {
            return find("select distinct v from Voluntario v join v.areasAptas a where a.id = ?1 order by v.nome", areaId).list();
        }
        if (Boolean.TRUE.equals(apenasAtivos)) {
            return find("ativo = true order by nome").list();
        }
        return find("order by nome").list();
    }
}
