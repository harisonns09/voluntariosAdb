package org.igreja.escala.repository;

import io.quarkus.hibernate.orm.panache.PanacheRepository;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;
import org.igreja.escala.entity.Evento;

import java.util.List;

@ApplicationScoped
public class EventoRepository implements PanacheRepository<Evento> {

    public List<Evento> listOrdenadosPorData() {
        return listAll(Sort.by("dataHoraInicio").ascending());
    }
}
