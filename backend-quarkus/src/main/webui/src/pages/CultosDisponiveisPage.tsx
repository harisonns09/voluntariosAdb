import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Check, ChevronLeft, ChevronRight, HandHeart, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { areaService } from '../api/areaService';
import { escalaService } from '../api/escalaService';
import { eventoService } from '../api/eventoService';
import { voluntarioService, type VoluntarioSugestaoPublica } from '../api/voluntarioService';
import { Layout } from '../components/Layout';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import type { AreaResponse, EscalaResponse, EventoResponse } from '../types';
import { formatarDataCompleta, formatarHorarioIntervalo } from '../utils/dateFormat';

interface EscalaPendenteForm {
  evento: EventoResponse;
  area: AreaResponse;
}

const EVENTOS_POR_PAGINA = 5;

function mascaraTelefone(valor: string): string {
  const digitos = valor.replace(/\D/g, '').slice(0, 11);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  if (digitos.length <= 10) return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export function CultosDisponiveisPage() {
  const { user } = useAuth();
  const meuVoluntarioId = user?.voluntarioId ?? null;
  const [eventos, setEventos] = useState<EventoResponse[]>([]);
  const [areas, setAreas] = useState<AreaResponse[]>([]);
  const [escalasPorEvento, setEscalasPorEvento] = useState<Record<number, EscalaResponse[]>>({});
  const [loading, setLoading] = useState(true);
  const [escalandoChave, setEscalandoChave] = useState<string | null>(null);
  const [formPendente, setFormPendente] = useState<EscalaPendenteForm | null>(null);
  const [nomeForm, setNomeForm] = useState('');
  const [telefoneForm, setTelefoneForm] = useState('');
  const [enviandoForm, setEnviandoForm] = useState(false);
  const [sugestoes, setSugestoes] = useState<VoluntarioSugestaoPublica[]>([]);
  const [mostrarSugestoes, setMostrarSugestoes] = useState(false);
  const [pagina, setPagina] = useState(0);
  const totalPaginas = Math.ceil(eventos.length / EVENTOS_POR_PAGINA);
  const eventosPagina = eventos.slice(pagina * EVENTOS_POR_PAGINA, (pagina + 1) * EVENTOS_POR_PAGINA);

  useEffect(() => {
    if (!formPendente) return;
    const termo = nomeForm.trim();
    if (termo.length < 3) {
      setSugestoes([]);
      return;
    }
    const timer = setTimeout(() => {
      voluntarioService
        .buscarPublico(termo)
        .then(setSugestoes)
        .catch(() => setSugestoes([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [nomeForm, formPendente]);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const [listaEventos, listaAreas] = await Promise.all([
        eventoService.listar(),
        areaService.listar(true),
      ]);

      const agora = Date.now();
      const futuros = listaEventos.filter((ev) => new Date(ev.dataHoraFim).getTime() >= agora);

      const escalasEntries = await Promise.all(
        futuros.map(async (ev) => {
          const lista = await escalaService.listarPorEvento(ev.id);
          return [ev.id, lista] as const;
        }),
      );

      const mapa: Record<number, EscalaResponse[]> = {};
      for (const [evId, lista] of escalasEntries) {
        mapa[evId] = lista;
      }

      setEventos(futuros);
      setPagina(0);
      setAreas(listaAreas);
      setEscalasPorEvento(mapa);
    } catch {
      // Erros já tratados no interceptor Axios
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handleAutoEscalar = async (evento: EventoResponse, area: AreaResponse) => {
    if (!meuVoluntarioId) {
      setNomeForm('');
      setTelefoneForm('');
      setFormPendente({ evento, area });
      return;
    }
    const chave = `${evento.id}-${area.id}`;
    setEscalandoChave(chave);
    try {
      const criada = await escalaService.autoEscalar({
        eventoId: evento.id,
        areaId: area.id,
      });
      setEscalasPorEvento((prev) => ({
        ...prev,
        [evento.id]: [...(prev[evento.id] ?? []), criada],
      }));
      toast.success(`Você se escalou em ${area.nome} para ${evento.titulo}.`);
    } catch {
      // Conflito, indisponibilidade ou lotação já exibidos pelo interceptor
    } finally {
      setEscalandoChave(null);
    }
  };

  const handleConfirmarPendente = async (escala: EscalaResponse) => {
    const chave = `confirm-${escala.id}`;
    setEscalandoChave(chave);
    try {
      const atualizada = await escalaService.confirmar(escala.id);
      setEscalasPorEvento((prev) => ({
        ...prev,
        [escala.eventoId]: (prev[escala.eventoId] ?? []).map((e) =>
          e.id === atualizada.id ? atualizada : e,
        ),
      }));
      toast.success('Presença confirmada com sucesso.');
    } catch {
      // Tratado no interceptor
    } finally {
      setEscalandoChave(null);
    }
  };

  const handleEnviarFormPublico = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formPendente) return;
    const nome = nomeForm.trim();
    const digitos = telefoneForm.replace(/\D/g, '');
    if (nome.length < 2) {
      toast.error('Informe seu nome.');
      return;
    }
    if (digitos.length < 10 || digitos.length > 11) {
      toast.error('Informe um telefone válido com DDD.');
      return;
    }
    setEnviandoForm(true);
    try {
      await escalaService.escalarPublico({
        nome,
        telefone: digitos,
        eventoId: formPendente.evento.id,
        areaId: formPendente.area.id,
      });
      toast.success(`Você se escalou em ${formPendente.area.nome} para ${formPendente.evento.titulo}.`);
      setFormPendente(null);
      await carregar();
    } catch {
      // Erros já tratados no interceptor Axios
    } finally {
      setEnviandoForm(false);
    }
  };

  return (
    <Layout
      title="Cultos Disponíveis"
      subtitle="Escolha um culto e clique para se escalar em uma vaga aberta."
      action={
        user ? (
          <Link
            to="/minhas-escalas"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <span>Ver minhas escalas</span>
          </Link>
        ) : undefined
      }
    >
      <div className="space-y-6">
          {/* Lista de próximos cultos */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : eventos.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <CalendarDays className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-base font-medium text-slate-900">
                Nenhum culto futuro aberto no momento
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Assim que a liderança cadastrar os próximos cultos, eles aparecerão aqui para você escolher onde servir.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {eventosPagina.map((evento) => {
                const escalasEvento = escalasPorEvento[evento.id] ?? [];
                const minhaEscalaAtivaNoEvento = escalasEvento.find(
                  (e) =>
                    meuVoluntarioId !== null &&
                    e.voluntarioId === meuVoluntarioId &&
                    (e.status === 'PENDENTE' || e.status === 'CONFIRMADO'),
                );

                return (
                  <section
                    key={evento.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                  >
                    {/* Cabeçalho do culto */}
                    <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-lg font-semibold text-slate-900">{evento.titulo}</h2>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-slate-600 font-mono tabular-nums">
                          <span>{formatarDataCompleta(evento.dataHoraInicio)}</span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span>
                            {formatarHorarioIntervalo(evento.dataHoraInicio, evento.dataHoraFim)}
                          </span>
                        </div>
                        {evento.observacoes && (
                          <p className="mt-1 text-xs text-slate-500">{evento.observacoes}</p>
                        )}
                      </div>

                      {minhaEscalaAtivaNoEvento && (
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="text-xs font-medium text-slate-600">
                            Você em{' '}
                            <strong className="text-slate-900">
                              {minhaEscalaAtivaNoEvento.areaNome}
                            </strong>
                          </span>
                          <StatusBadge status={minhaEscalaAtivaNoEvento.status} />
                        </div>
                      )}
                    </div>

                    {/* Lista de áreas deste culto */}
                    {areas.length === 0 ? (
                      <div className="px-6 py-8 text-center text-sm text-slate-500">
                        Nenhuma área cadastrada no momento.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {areas.map((area) => {
                          const alocacoesArea = escalasEvento.filter(
                            (e) =>
                              e.areaId === area.id &&
                              (e.status === 'PENDENTE' || e.status === 'CONFIRMADO'),
                          );
                          const vagasRestantes = Math.max(
                            0,
                            area.vagasPadraoPorEvento - alocacoesArea.length,
                          );
                          const minhaAlocacaoAqui = alocacoesArea.find(
                            (e) => meuVoluntarioId !== null && e.voluntarioId === meuVoluntarioId,
                          );
                          const escaladoEmOutraArea =
                            Boolean(minhaEscalaAtivaNoEvento) && !minhaAlocacaoAqui;
                          const chave = `${evento.id}-${area.id}`;

                          return (
                            <div
                              key={area.id}
                              className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <h3 className="text-sm font-semibold text-slate-900">
                                    {area.nome}
                                  </h3>
                                  <span
                                    className={`text-xs font-mono tabular-nums font-medium ${
                                      vagasRestantes > 0 ? 'text-blue-700' : 'text-emerald-700'
                                    }`}
                                  >
                                    {alocacoesArea.length}/{area.vagasPadraoPorEvento} vagas
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                  <Users className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                                  {alocacoesArea.length > 0 ? (
                                    <span className="truncate">
                                      Equipe: {alocacoesArea.map((a) => a.voluntarioNome).join(', ')}
                                    </span>
                                  ) : (
                                    <span>Nenhum voluntário escalado ainda</span>
                                  )}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {minhaAlocacaoAqui ? (
                                  minhaAlocacaoAqui.status === 'PENDENTE' ? (
                                    <button
                                      type="button"
                                      disabled={escalandoChave === `confirm-${minhaAlocacaoAqui.id}`}
                                      onClick={() => handleConfirmarPendente(minhaAlocacaoAqui)}
                                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                      <Check className="w-4 h-4" />
                                      <span>Confirmar presença</span>
                                    </button>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 whitespace-nowrap">
                                      <Check className="w-4 h-4" />
                                      <span>Você está escalado</span>
                                    </span>
                                  )
                                ) : escaladoEmOutraArea ? (
                                  <span className="text-xs text-slate-400 whitespace-nowrap">
                                    Já escalado neste culto
                                  </span>
                                ) : vagasRestantes === 0 ? (
                                  <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                                    Vagas preenchidas
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={escalandoChave === chave}
                                    onClick={() => handleAutoEscalar(evento, area)}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    <HandHeart className="w-4 h-4" />
                                    <span>
                                      {escalandoChave === chave ? 'Escalando...' : 'Me escalar'}
                                    </span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {totalPaginas > 1 && (
            <nav className="mt-6 flex items-center justify-center gap-4" aria-label="Paginação de cultos">
              <button
                type="button"
                onClick={() => setPagina((p) => Math.max(0, p - 1))}
                disabled={pagina === 0}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </button>
              <span className="text-sm text-slate-600 font-mono tabular-nums">
                {pagina + 1} / {totalPaginas}
              </span>
              <button
                type="button"
                onClick={() => setPagina((p) => Math.min(totalPaginas - 1, p + 1))}
                disabled={pagina >= totalPaginas - 1}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                Próxima
                <ChevronRight className="w-4 h-4" />
              </button>
            </nav>
          )}
        </div>

      {formPendente && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleEnviarFormPublico}
            className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Me escalar</h2>
                <p className="mt-1 text-sm text-slate-600">
                  {formPendente.area.nome} · {formPendente.evento.titulo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormPendente(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1 relative">
              <label htmlFor="nome-publico" className="text-sm font-medium text-slate-700">
                Seu nome
              </label>
              <input
                id="nome-publico"
                type="text"
                autoFocus
              autoComplete="off"
              value={nomeForm}
              onChange={(e) => {
                setNomeForm(e.target.value);
                setMostrarSugestoes(true);
              }}
              onBlur={() => setTimeout(() => setMostrarSugestoes(false), 150)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              placeholder="Ex.: Maria Silva"
            />
            {mostrarSugestoes && sugestoes.length > 0 && (
              <ul className="absolute z-10 left-0 right-0 mt-1 bg-white border border-slate-300 rounded-lg shadow-lg max-h-48 overflow-auto">
                {sugestoes.map((s) => (
                  <li key={`${s.nome}-${s.telefone}`}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setNomeForm(s.nome);
                        setTelefoneForm(s.telefone ? mascaraTelefone(s.telefone) : '');
                        setMostrarSugestoes(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 cursor-pointer flex justify-between gap-2"
                    >
                      <span className="font-medium text-slate-800">{s.nome}</span>
                      {s.telefone && (
                        <span className="font-mono text-xs text-slate-500">{mascaraTelefone(s.telefone)}</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            </div>

            <div className="space-y-1">
              <label htmlFor="telefone-publico" className="text-sm font-medium text-slate-700">
                Seu telefone (com DDD)
              </label>
              <input
                id="telefone-publico"
                type="tel"
                inputMode="tel"
                value={telefoneForm}
                onChange={(e) => setTelefoneForm(mascaraTelefone(e.target.value))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                placeholder="(11) 99999-9999"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFormPendente(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={enviandoForm}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {enviandoForm ? 'Enviando...' : 'Confirmar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
