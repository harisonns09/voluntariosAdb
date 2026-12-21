package org.igreja.escala.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.eclipse.microprofile.jwt.JsonWebToken;
import org.igreja.escala.dto.AutoEscalarRequest;
import org.igreja.escala.dto.EscalaPublicaRequest;
import org.igreja.escala.dto.EscalaCreateRequest;
import org.igreja.escala.dto.EscalaResponse;
import org.igreja.escala.dto.EscalaSubstituirRequest;
import org.igreja.escala.dto.SugestaoEscalaResponse;
import org.igreja.escala.entity.Area;
import org.igreja.escala.entity.Escala;
import org.igreja.escala.entity.Evento;
import org.igreja.escala.entity.Voluntario;
import org.igreja.escala.enums.StatusEscala;
import org.igreja.escala.exception.AcessoNegadoException;
import org.igreja.escala.exception.RecursoNaoEncontradoException;
import org.igreja.escala.exception.RegraNegocioException;
import org.igreja.escala.repository.AreaRepository;
import org.igreja.escala.repository.EscalaRepository;
import org.igreja.escala.repository.EventoRepository;
import org.igreja.escala.repository.IndisponibilidadeRepository;
import org.igreja.escala.repository.VoluntarioRepository;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@ApplicationScoped
public class EscalaService {

    private static final DateTimeFormatter DATA_FMT =
        DateTimeFormatter.ofPattern("EEEE, dd/MM/yyyy", new Locale("pt", "BR"));
    private static final DateTimeFormatter HORA_FMT =
        DateTimeFormatter.ofPattern("HH:mm");

    @Inject
    EscalaRepository escalaRepository;

    @Inject
    EventoRepository eventoRepository;

    @Inject
    AreaRepository areaRepository;

    @Inject
    VoluntarioRepository voluntarioRepository;

    @Inject
    IndisponibilidadeRepository indisponibilidadeRepository;

    public List<EscalaResponse> listarPorEvento(Long eventoId) {
        eventoRepository.findByIdOptional(eventoId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Evento não encontrado."));
        return escalaRepository.findByEventoId(eventoId).stream()
            .map(EscalaResponse::fromEntity)
            .toList();
    }

    public List<EscalaResponse> listarMinhasEscalas(JsonWebToken jwt) {
        Long voluntarioId = extrairVoluntarioId(jwt);
        if (voluntarioId == null) {
            return List.of();
        }
        return escalaRepository.findByVoluntarioId(voluntarioId).stream()
            .map(EscalaResponse::fromEntity)
            .toList();
    }

    @Transactional
    public EscalaResponse criarAlocacao(EscalaCreateRequest request) {
        Evento evento = eventoRepository.findByIdOptional(request.eventoId())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Evento não encontrado."));
        Area area = areaRepository.findByIdOptional(request.areaId())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Área não encontrada."));
        Voluntario voluntario = voluntarioRepository.findByIdOptional(request.voluntarioId())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Voluntário não encontrado."));

        validarAlocacao(evento, area, voluntario, null);

        Escala escala = new Escala();
        escala.setEvento(evento);
        escala.setArea(area);
        escala.setVoluntario(voluntario);
        escala.setStatus(StatusEscala.PENDENTE);

        escalaRepository.persist(escala);
        return EscalaResponse.fromEntity(escala);
    }

    @Transactional
    public EscalaResponse autoEscalar(AutoEscalarRequest request, JsonWebToken jwt) {
        Long voluntarioId = extrairVoluntarioId(jwt);
        if (voluntarioId == null) {
            throw new AcessoNegadoException("Seu usuário não possui vínculo com um cadastro de voluntário.");
        }

        Evento evento = eventoRepository.findByIdOptional(request.eventoId())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Evento não encontrado."));
        if (!evento.isVisivel()) {
            throw new RegraNegocioException("Este culto ainda não está aberto para inscrições.");
        }
        if (evento.getDataHoraFim().isBefore(LocalDateTime.now())) {
            throw new RegraNegocioException("Não é possível se escalar em um culto que já foi encerrado.");
        }

        Area area = areaRepository.findByIdOptional(request.areaId())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Área não encontrada."));
        Voluntario voluntario = voluntarioRepository.findByIdOptional(voluntarioId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Voluntário não encontrado."));

        long ocupadas = escalaRepository.countAlocacoesAtivasPorEventoEArea(evento.getId(), area.getId());
        if (ocupadas >= area.getVagasPadraoPorEvento()) {
            throw new RegraNegocioException("Todas as vagas para a área " + area.getNome() + " neste culto já estão preenchidas.");
        }

        validarAlocacao(evento, area, voluntario, null);

        Escala escala = new Escala();
        escala.setEvento(evento);
        escala.setArea(area);
        escala.setVoluntario(voluntario);
        escala.setStatus(StatusEscala.CONFIRMADO);

        escalaRepository.persist(escala);
        return EscalaResponse.fromEntity(escala);
    }

    @Transactional
    public EscalaResponse escalarPublico(EscalaPublicaRequest request) {
        String digitos = request.telefone().replaceAll("\\D", "");
        if (digitos.length() < 10 || digitos.length() > 11) {
            throw new RegraNegocioException("Telefone inválido.");
        }

        Evento evento = eventoRepository.findByIdOptional(request.eventoId())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Evento não encontrado."));
        if (!evento.isVisivel()) {
            throw new RegraNegocioException("Este culto ainda não está aberto para inscrições.");
        }
        if (evento.getDataHoraFim().isBefore(LocalDateTime.now())) {
            throw new RegraNegocioException("Não é possível se escalar em um culto que já foi encerrado.");
        }

        Area area = areaRepository.findByIdOptional(request.areaId())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Área não encontrada."));

        String email = "tel" + digitos + "@publico.local";
        Voluntario voluntario = voluntarioRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            Voluntario novo = new Voluntario();
            novo.setNome(request.nome().trim());
            novo.setTelefone(request.telefone().trim());
            novo.setEmail(email);
            novo.setAtivo(true);
            voluntarioRepository.persist(novo);
            return novo;
        });

        long ocupadas = escalaRepository.countAlocacoesAtivasPorEventoEArea(evento.getId(), area.getId());
        if (ocupadas >= area.getVagasPadraoPorEvento()) {
            throw new RegraNegocioException("Todas as vagas para a área " + area.getNome() + " neste culto já estão preenchidas.");
        }

        validarAlocacao(evento, area, voluntario, null);

        Escala escala = new Escala();
        escala.setEvento(evento);
        escala.setArea(area);
        escala.setVoluntario(voluntario);
        escala.setStatus(StatusEscala.CONFIRMADO);

        escalaRepository.persist(escala);
        return EscalaResponse.fromEntity(escala);
    }

    @Transactional
    public SugestaoEscalaResponse gerarSugestaoAutomatica(Long eventoId) {
        Evento evento = eventoRepository.findByIdOptional(eventoId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Evento não encontrado."));

        List<Area> areasAtivas = areaRepository.listAtivasOrdenadas();
        List<EscalaResponse> novasAlocacoes = new ArrayList<>();
        Set<Long> voluntariosAlocadosNestaExecucao = new HashSet<>();

        for (Area area : areasAtivas) {
            long ocupadas = escalaRepository.countAlocacoesAtivasPorEventoEArea(evento.getId(), area.getId());
            int vagasRestantes = area.getVagasPadraoPorEvento() - (int) ocupadas;
            if (vagasRestantes <= 0) {
                continue;
            }

            List<Voluntario> candidatos = voluntarioRepository.findAtivos();
            Map<Long, LocalDateTime> ultimaParticipacaoMap = new HashMap<>();

            List<Voluntario> elegiveis = new ArrayList<>();
            for (Voluntario candidato : candidatos) {
                if (voluntariosAlocadosNestaExecucao.contains(candidato.getId())) {
                    continue;
                }
                if (escalaRepository.existeConflitoHorario(
                    candidato.getId(), evento.getDataHoraInicio(), evento.getDataHoraFim(), null)) {
                    continue;
                }
                if (indisponibilidadeRepository.existeIndisponibilidadeNoPeriodo(
                    candidato.getId(), evento.getDataHoraInicio(), evento.getDataHoraFim())) {
                    continue;
                }

                LocalDateTime ultima = escalaRepository
                    .findUltimaParticipacaoNaArea(candidato.getId(), area.getId(), evento.getDataHoraInicio())
                    .orElse(LocalDateTime.MIN);
                ultimaParticipacaoMap.put(candidato.getId(), ultima);
                elegiveis.add(candidato);
            }

            // Rodízio justo: quem nunca serviu ou está há mais tempo sem servir na área tem prioridade
            elegiveis.sort(Comparator
                .comparing((Voluntario v) -> ultimaParticipacaoMap.get(v.getId()))
                .thenComparing(Voluntario::getNome, String.CASE_INSENSITIVE_ORDER));

            int preencher = Math.min(vagasRestantes, elegiveis.size());
            for (int i = 0; i < preencher; i++) {
                Voluntario escolhido = elegiveis.get(i);
                Escala nova = new Escala();
                nova.setEvento(evento);
                nova.setArea(area);
                nova.setVoluntario(escolhido);
                nova.setStatus(StatusEscala.PENDENTE);
                escalaRepository.persist(nova);

                voluntariosAlocadosNestaExecucao.add(escolhido.getId());
                novasAlocacoes.add(EscalaResponse.fromEntity(nova));
            }
        }

        return new SugestaoEscalaResponse(
            evento.getId(),
            evento.getTitulo(),
            novasAlocacoes.size(),
            novasAlocacoes
        );
    }

    @Transactional
    public EscalaResponse confirmar(Long escalaId, JsonWebToken jwt) {
        Escala escala = escalaRepository.findByIdOptional(escalaId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Alocação de escala não encontrada."));

        validarPermissaoVoluntario(escala, jwt);

        if (escala.getStatus() == StatusEscala.SUBSTITUIDO) {
            throw new RegraNegocioException("Esta alocação já foi substituída e não pode ser confirmada.");
        }

        escala.setStatus(StatusEscala.CONFIRMADO);
        return EscalaResponse.fromEntity(escala);
    }

    @Transactional
    public EscalaResponse recusar(Long escalaId, JsonWebToken jwt) {
        Escala escala = escalaRepository.findByIdOptional(escalaId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Alocação de escala não encontrada."));

        validarPermissaoVoluntario(escala, jwt);

        if (escala.getStatus() == StatusEscala.SUBSTITUIDO) {
            throw new RegraNegocioException("Esta alocação já foi substituída.");
        }

        escala.setStatus(StatusEscala.RECUSADO);
        return EscalaResponse.fromEntity(escala);
    }

    @Transactional
    public EscalaResponse substituir(Long escalaId, EscalaSubstituirRequest request) {
        Escala escalaAtual = escalaRepository.findByIdOptional(escalaId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Alocação de escala não encontrada."));

        if (escalaAtual.getStatus() == StatusEscala.SUBSTITUIDO) {
            throw new RegraNegocioException("Esta alocação já foi substituída anteriormente.");
        }

        Voluntario substituto = voluntarioRepository.findByIdOptional(request.novoVoluntarioId())
            .orElseThrow(() -> new RecursoNaoEncontradoException("Voluntário substituto não encontrado."));

        if (escalaAtual.getVoluntario().getId().equals(substituto.getId())) {
            throw new RegraNegocioException("O voluntário substituto deve ser diferente do voluntário atual.");
        }

        validarAlocacao(escalaAtual.getEvento(), escalaAtual.getArea(), substituto, escalaAtual.getId());

        escalaAtual.setStatus(StatusEscala.SUBSTITUIDO);

        Escala novaEscala = new Escala();
        novaEscala.setEvento(escalaAtual.getEvento());
        novaEscala.setArea(escalaAtual.getArea());
        novaEscala.setVoluntario(substituto);
        novaEscala.setStatus(StatusEscala.PENDENTE);
        escalaRepository.persist(novaEscala);

        return EscalaResponse.fromEntity(novaEscala);
    }

    @Transactional
    public void excluir(Long escalaId) {
        Escala escala = escalaRepository.findByIdOptional(escalaId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Alocação de escala não encontrada."));
        escalaRepository.delete(escala);
    }

    public String gerarResumoWhatsApp(Long eventoId) {
        Evento evento = eventoRepository.findByIdOptional(eventoId)
            .orElseThrow(() -> new RecursoNaoEncontradoException("Evento não encontrado."));

        List<Area> areasAtivas = areaRepository.listAtivasOrdenadas();
        List<Escala> escalas = escalaRepository.findByEventoId(eventoId);

        Map<Long, List<Escala>> porArea = new LinkedHashMap<>();
        for (Area area : areasAtivas) {
            porArea.put(area.getId(), new ArrayList<>());
        }
        for (Escala e : escalas) {
            if (e.getStatus() == StatusEscala.SUBSTITUIDO) {
                continue;
            }
            porArea.computeIfAbsent(e.getArea().getId(), k -> new ArrayList<>()).add(e);
        }

        String dataFormatada = capitalizar(evento.getDataHoraInicio().format(DATA_FMT));
        String horarioFormatado = evento.getDataHoraInicio().format(HORA_FMT) + " às " + evento.getDataHoraFim().format(HORA_FMT);

        StringBuilder sb = new StringBuilder();
        sb.append("⛪ *ESCALA DE VOLUNTÁRIOS*\n");
        sb.append("📌 *").append(evento.getTitulo()).append("*\n");
        sb.append("🗓️ ").append(dataFormatada).append("\n");
        sb.append("⏰ ").append(horarioFormatado).append("\n");
        if (evento.getObservacoes() != null && !evento.getObservacoes().isBlank()) {
            sb.append("📝 _").append(evento.getObservacoes()).append("_\n");
        }
        sb.append("\n");

        for (Area area : areasAtivas) {
            List<Escala> listaArea = porArea.getOrDefault(area.getId(), List.of());
            sb.append("🔹 *").append(area.getNome()).append("* (")
                .append(listaArea.stream().filter(e -> e.getStatus() != StatusEscala.RECUSADO).count())
                .append("/").append(area.getVagasPadraoPorEvento()).append(")\n");

            if (listaArea.isEmpty()) {
                sb.append("   • _Sem voluntários escalados_\n");
            } else {
                for (Escala e : listaArea) {
                    String icone = switch (e.getStatus()) {
                        case CONFIRMADO -> "✅";
                        case PENDENTE -> "⏳";
                        case RECUSADO -> "❌";
                        case SUBSTITUIDO -> "🔄";
                    };
                    sb.append("   ").append(icone).append(" ").append(e.getVoluntario().getNome()).append("\n");
                }
            }
            sb.append("\n");
        }

        sb.append("🙏 _Por favor, confirme sua presença no aplicativo._");
        return sb.toString();
    }

    private void validarAlocacao(Evento evento, Area area, Voluntario voluntario, Long ignorarEscalaId) {
        if (!area.isAtivo()) {
            throw new RegraNegocioException("A área selecionada está inativa e não aceita novas alocações.");
        }
        // Qualquer voluntário ativo pode ser escalado em qualquer área.
        if (!voluntario.isAtivo()) {
            throw new RegraNegocioException("O voluntário selecionado está inativo.");
        }

        // 1. Bloqueio de conflito de horário (mesmo evento ou eventos sobrepostos)
        boolean conflito = escalaRepository.existeConflitoHorario(
            voluntario.getId(),
            evento.getDataHoraInicio(),
            evento.getDataHoraFim(),
            ignorarEscalaId
        );
        if (conflito) {
            throw new RegraNegocioException(
                "Conflito de horário: " + voluntario.getNome() + " já está escalado em outra área ou evento no mesmo período."
            );
        }

        // 3. Respeito à indisponibilidade
        boolean indisponivel = indisponibilidadeRepository.existeIndisponibilidadeNoPeriodo(
            voluntario.getId(),
            evento.getDataHoraInicio(),
            evento.getDataHoraFim()
        );
        if (indisponivel) {
            throw new RegraNegocioException(
                "Voluntário indisponível nesta data: " + voluntario.getNome() + " informou indisponibilidade para este período."
            );
        }
    }

    private void validarPermissaoVoluntario(Escala escala, JsonWebToken jwt) {
        boolean isGestor = jwt.getGroups().contains("ADMIN") || jwt.getGroups().contains("LIDER");
        if (isGestor) {
            return;
        }
        Long voluntarioIdToken = extrairVoluntarioId(jwt);
        if (voluntarioIdToken == null || !escala.getVoluntario().getId().equals(voluntarioIdToken)) {
            throw new AcessoNegadoException("Você só pode confirmar ou recusar escalas atribuídas a você.");
        }
    }

    private Long extrairVoluntarioId(JsonWebToken jwt) {
        Object claim = jwt.getClaim("voluntarioId");
        if (claim == null) {
            return null;
        }
        return Long.valueOf(claim.toString());
    }

    private String capitalizar(String valor) {
        if (valor == null || valor.isEmpty()) {
            return "";
        }
        return valor.substring(0, 1).toUpperCase() + valor.substring(1);
    }
}
