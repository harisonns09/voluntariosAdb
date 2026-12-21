package org.igreja.escala.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.igreja.escala.dto.EventoRequest;
import org.igreja.escala.dto.EventoResponse;
import org.igreja.escala.entity.Evento;
import org.igreja.escala.exception.RecursoNaoEncontradoException;
import org.igreja.escala.exception.RegraNegocioException;
import org.igreja.escala.repository.EventoRepository;

import java.util.List;

@ApplicationScoped
public class EventoService {

    @Inject
    EventoRepository eventoRepository;

    public List<EventoResponse> listar(boolean incluirOcultos) {
        return eventoRepository.listOrdenadosPorData().stream()
            .filter(ev -> incluirOcultos || ev.isVisivel())
            .map(EventoResponse::fromEntity)
            .toList();
    }

    public EventoResponse buscarPorId(Long id, boolean incluirOculto) {
        Evento evento = eventoRepository.findByIdOptional(id)
            .filter(ev -> incluirOculto || ev.isVisivel())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Evento não encontrado."));
        return EventoResponse.fromEntity(evento);
    }

    @Transactional
    public EventoResponse alterarVisibilidade(Long id, boolean visivel) {
        Evento evento = eventoRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Evento não encontrado."));
        evento.setVisivel(visivel);
        return EventoResponse.fromEntity(evento);
    }

    @Transactional
    public EventoResponse criar(EventoRequest request) {
        validarPeriodo(request);

        Evento evento = new Evento();
        evento.setTitulo(request.titulo().trim());
        evento.setDataHoraInicio(request.dataHoraInicio());
        evento.setDataHoraFim(request.dataHoraFim());
        evento.setObservacoes(request.observacoes() != null ? request.observacoes().trim() : null);

        eventoRepository.persist(evento);
        return EventoResponse.fromEntity(evento);
    }

    @Transactional
    public EventoResponse atualizar(Long id, EventoRequest request) {
        validarPeriodo(request);

        Evento evento = eventoRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Evento não encontrado."));

        evento.setTitulo(request.titulo().trim());
        evento.setDataHoraInicio(request.dataHoraInicio());
        evento.setDataHoraFim(request.dataHoraFim());
        return EventoResponse.fromEntity(evento);
    }

    @Transactional
    public void excluir(Long id) {
        Evento evento = eventoRepository.findByIdOptional(id)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Evento não encontrado."));
        eventoRepository.delete(evento);
    }

    private void validarPeriodo(EventoRequest request) {
        if (!request.dataHoraFim().isAfter(request.dataHoraInicio())) {
            throw new RegraNegocioException("A data/hora de término do evento deve ser posterior à data/hora de início.");
        }
    }
}
