package org.igreja.escala.repository;

import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import org.igreja.escala.entity.Indisponibilidade;

import java.time.LocalDateTime;
import java.util.List;

@ApplicationScoped
public class IndisponibilidadeRepository implements PanacheRepository<Indisponibilidade> {

    public List<Indisponibilidade> findByVoluntarioId(Long voluntarioId) {
        return find("voluntario.id = ?1 order by dataInicio desc", voluntarioId).list();
    }

    public List<Indisponibilidade> listTodasOrdenadas() {
        return find("order by dataInicio desc").list();
    }

    public boolean existeIndisponibilidadeNoPeriodo(Long voluntarioId, LocalDateTime inicio, LocalDateTime fim) {
        return count(
            "voluntario.id = ?1 and dataInicio < ?2 and dataFim > ?3",
            voluntarioId,
            fim,
            inicio
        ) > 0;
    }
}
