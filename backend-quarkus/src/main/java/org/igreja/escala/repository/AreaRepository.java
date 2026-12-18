package org.igreja.escala.repository;

import io.quarkus.hibernate.orm.panache.PanacheRepository;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;
import org.igreja.escala.entity.Area;

import java.util.List;
import java.util.Optional;

@ApplicationScoped
public class AreaRepository implements PanacheRepository<Area> {

    public Optional<Area> findByNomeIgnoreCase(String nome) {
        return find("lower(nome) = lower(?1)", nome).firstResultOptional();
    }

    public List<Area> listAtivasOrdenadas() {
        return list("ativo = true", Sort.by("nome"));
    }

    public List<Area> listTodasOrdenadas() {
        return listAll(Sort.by("nome"));
    }
}
