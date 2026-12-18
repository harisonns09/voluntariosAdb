import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Check, HandHeart, Users } from 'lucide-react';
import { toast } from 'sonner';
import { areaService } from '../api/areaService';
import { escalaService } from '../api/escalaService';
import { eventoService } from '../api/eventoService';
import { voluntarioService } from '../api/voluntarioService';
import { Layout } from '../components/Layout';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import type { AreaResponse, EscalaResponse, EventoResponse, VoluntarioResponse } from '../types';
import { formatarDataCompleta, formatarHorarioIntervalo } from '../utils/dateFormat';

export function CultosDisponiveisPage() {
  const { user } = useAuth();
  const [perfilVoluntario, setPerfilVoluntario] = useState<VoluntarioResponse | null>(null);
  const [eventos, setEventos] = useState<EventoResponse[]>([]);
  const [areas, setAreas] = useState<AreaResponse[]>([]);
  const [escalasPorEvento, setEscalasPorEvento] = useState<Record<number, EscalaResponse[]>>({});
  const [loading, setLoading] = useState(true);
  const [apenasMinhasAreas, setApenasMinhasAreas] = useState(true);
  const [escalandoChave, setEscalandoChave] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const [meuPerfil, listaEventos, listaAreas] = await Promise.all([
        voluntarioService.meuPerfil(),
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

      setPerfilVoluntario(meuPerfil);
      setEventos(futuros);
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

  const areasAptasIds = new Set(perfilVoluntario?.areasAptas.map((a) => a.id) ?? []);

  const handleAutoEscalar = async (evento: EventoResponse, area: AreaResponse) => {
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

  const areasVisiveis =
    apenasMinhasAreas && perfilVoluntario
      ? areas.filter((a) => areasAptasIds.has(a.id))
      : areas;

  return (
    <Layout
      title="Cultos Disponíveis"
      subtitle="Escolha um culto e clique para se escalar em uma vaga aberta nas suas áreas de serviço."
      action={
        <Link
          to="/minhas-escalas"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
        >
          <span>Ver minhas escalas</span>
        </Link>
      }
    >
      {!user?.voluntarioId ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <HandHeart className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900">
            Conta sem vínculo de voluntário
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            Para se escalar diretamente nos cultos, sua conta precisa estar vinculada a um cadastro de voluntário com áreas aptas definidas.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Barra de áreas aptas + filtro */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm text-slate-600">
              <span className="font-medium text-slate-900">Suas áreas aptas:</span>{' '}
              {perfilVoluntario && perfilVoluntario.areasAptas.length > 0 ? (
                <span>{perfilVoluntario.areasAptas.map((a) => a.nome).join(' · ')}</span>
              ) : (
                <span className="text-slate-400">Nenhuma área vinculada ainda</span>
              )}
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setApenasMinhasAreas(true)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  apenasMinhasAreas
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Minhas áreas
              </button>
              <button
                type="button"
                onClick={() => setApenasMinhasAreas(false)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  !apenasMinhasAreas
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Todas as áreas
              </button>
            </div>
          </div>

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
              {eventos.map((evento) => {
                const escalasEvento = escalasPorEvento[evento.id] ?? [];
                const minhaEscalaAtivaNoEvento = escalasEvento.find(
                  (e) =>
                    e.voluntarioId === user.voluntarioId &&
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
                    {areasVisiveis.length === 0 ? (
                      <div className="px-6 py-8 text-center text-sm text-slate-500">
                        Você ainda não tem áreas aptas vinculadas. Alterne para &ldquo;Todas as áreas&rdquo; para visualizar os ministérios.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {areasVisiveis.map((area) => {
                          const alocacoesArea = escalasEvento.filter(
                            (e) =>
                              e.areaId === area.id &&
                              (e.status === 'PENDENTE' || e.status === 'CONFIRMADO'),
                          );
                          const vagasRestantes = Math.max(
                            0,
                            area.vagasPadraoPorEvento - alocacoesArea.length,
                          );
                          const apto = areasAptasIds.has(area.id);
                          const minhaAlocacaoAqui = alocacoesArea.find(
                            (e) => e.voluntarioId === user.voluntarioId,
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
                                ) : !apto ? (
                                  <span className="text-xs text-slate-400 whitespace-nowrap">
                                    Sem aptidão vinculada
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
        </div>
      )}
    </Layout>
  );
}
