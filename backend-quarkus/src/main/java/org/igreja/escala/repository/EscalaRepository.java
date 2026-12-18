package org.igreja.escala.repository;

import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import org.igreja.escala.entity.Escala;
import org.igreja.escala.enums.StatusEscala;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@ApplicationScoped
public class EscalaRepository implements PanacheRepository<Escala> {

    public List<Escala> findByEventoId(Long eventoId) {
        return find(
            "select e from Escala e join fetch e.area a join fetch e.voluntario v join fetch e.evento ev " +
            "where ev.id = ?1 order by a.nome asc, v.nome asc",
            eventoId
        ).list();
    }

    public List<Escala> findByVoluntarioId(Long voluntarioId) {
        return find(
            "select e from Escala e join fetch e.area a join fetch e.voluntario v join fetch e.evento ev " +
            "where v.id = ?1 order by ev.dataHoraInicio asc",
            voluntarioId
        ).list();
    }

    public boolean existeConflitoHorario(Long voluntarioId, LocalDateTime inicio, LocalDateTime fim, Long ignorarEscalaId) {
        List<StatusEscala> statusAtivos = List.of(StatusEscala.PENDENTE, StatusEscala.CONFIRMADO);
        if (ignorarEscalaId != null) {
            return count(
                "voluntario.id = ?1 and status in (?2) and id <> ?3 and evento.dataHoraInicio < ?4 and evento.dataHoraFim > ?5",
                voluntarioId,
                statusAtivos,
                ignorarEscalaId,
                fim,
                inicio
            ) > 0;
        }
        return count(
            "voluntario.id = ?1 and status in (?2) and evento.dataHoraInicio < ?3 and evento.dataHoraFim > ?4",
            voluntarioId,
            statusAtivos,
            fim,
            inicio
        ) > 0;
    }

    public long countAlocacoesAtivasPorEventoEArea(Long eventoId, Long areaId) {
        List<StatusEscala> statusAtivos = List.of(StatusEscala.PENDENTE, StatusEscala.CONFIRMADO);
        return count(
            "evento.id = ?1 and area.id = ?2 and status in (?3)",
            eventoId,
            areaId,
            statusAtivos
        );
    }

    public Optional<LocalDateTime> findUltimaParticipacaoNaArea(Long voluntarioId, Long areaId, LocalDateTime referencia) {
        return getEntityManager()
            .createQuery(
                "select max(ev.dataHoraInicio) from Escala e join e.evento ev " +
                "where e.voluntario.id = :volId and e.area.id = :areaId " +
                "and e.status in (:statusAtivos) and ev.dataHoraInicio < :referencia",
                LocalDateTime.class
            )
            .setParameter("volId", voluntarioId)
            .setParameter("areaId", areaId)
            .setParameter("statusAtivos", List.of(StatusEscala.PENDENTE, StatusEscala.CONFIRMADO))
            .setParameter("referencia", referencia)
            .getResultStream()
            .filter(dt -> dt != null)
            .findFirst();
    }
}
