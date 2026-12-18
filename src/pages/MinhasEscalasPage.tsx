import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Check, HandHeart, X } from 'lucide-react';
import { toast } from 'sonner';
import { escalaService } from '../api/escalaService';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../contexts/AuthContext';
import type { EscalaResponse, StatusEscala } from '../types';
import { formatarDataCompleta, formatarHorarioIntervalo } from '../utils/dateFormat';

type FiltroStatus = 'TODOS' | StatusEscala;

export function MinhasEscalasPage() {
  const { user } = useAuth();
  const [escalas, setEscalas] = useState<EscalaResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState<FiltroStatus>('TODOS');
  const [acaoEmAndamento, setAcaoEmAndamento] = useState<number | null>(null);
  const [confirmacao, setConfirmacao] = useState<{
    escala: EscalaResponse;
    tipo: 'confirmar' | 'recusar';
  } | null>(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const dados = await escalaService.listarMinhas();
      setEscalas(dados);
    } catch {
      // Erro já notificado pelo interceptor Axios
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const executarAcao = async () => {
    if (!confirmacao) return;
    const { escala, tipo } = confirmacao;
    setAcaoEmAndamento(escala.id);
    try {
      const atualizada =
        tipo === 'confirmar'
          ? await escalaService.confirmar(escala.id)
          : await escalaService.recusar(escala.id);

      setEscalas((prev) => prev.map((item) => (item.id === atualizada.id ? atualizada : item)));
      toast.success(
        tipo === 'confirmar'
          ? 'Presença confirmada com sucesso.'
          : 'Escala recusada. O líder do ministério será sinalizado.',
      );
      setConfirmacao(null);
    } catch {
      // Tratado no interceptor
    } finally {
      setAcaoEmAndamento(null);
    }
  };

  const escalasFiltradas = escalas.filter((e) => (filtro === 'TODOS' ? true : e.status === filtro));

  const pendentesCount = escalas.filter((e) => e.status === 'PENDENTE').length;
  const confirmadasCount = escalas.filter((e) => e.status === 'CONFIRMADO').length;

  return (
    <Layout
      title="Minhas Escalas"
      subtitle="Consulte os próximos cultos em que você está escalado e confirme sua presença."
      action={
        user?.voluntarioId ? (
          <Link
            to="/cultos-disponiveis"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <HandHeart className="w-4 h-4" />
            <span>Me escalar em um culto</span>
          </Link>
        ) : undefined
      }
    >
      {!user?.voluntarioId ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <CalendarCheck className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-900">
            Conta sem vínculo de voluntário
          </h2>
          <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">
            Seu usuário administrativo não está vinculado a um cadastro de voluntário. Para receber escalas pessoais, vincule sua conta em Usuários.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Resumo + Filtro segmentado */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-sm text-slate-600 font-mono tabular-nums">
              <span>{escalas.length} total</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-amber-700 font-medium">{pendentesCount} pendentes</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-emerald-700 font-medium">{confirmadasCount} confirmadas</span>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
              {(
                [
                  { value: 'TODOS', label: 'Todas' },
                  { value: 'PENDENTE', label: 'Pendentes' },
                  { value: 'CONFIRMADO', label: 'Confirmadas' },
                  { value: 'RECUSADO', label: 'Recusadas' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setFiltro(tab.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    filtro === tab.value
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Lista de escalas */}
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : escalasFiltradas.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-base font-medium text-slate-900">Nenhuma escala encontrada</p>
              <p className="mt-1 text-sm text-slate-500">
                Quando um líder escalar você para um culto ou programação, ela aparecerá aqui.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {escalasFiltradas.map((escala) => {
                const podeResponder = escala.status !== 'SUBSTITUIDO';
                return (
                  <div
                    key={escala.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-base font-semibold text-slate-900">
                          {escala.eventoTitulo}
                        </h3>
                        <StatusBadge status={escala.status} />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                        <span className="font-medium text-slate-800">{escala.areaNome}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-xs sm:text-sm">
                          {formatarDataCompleta(escala.eventoDataHoraInicio)}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-xs sm:text-sm">
                          {formatarHorarioIntervalo(
                            escala.eventoDataHoraInicio,
                            escala.eventoDataHoraFim,
                          )}
                        </span>
                      </div>
                    </div>

                    {podeResponder && (
                      <div className="flex items-center gap-2 shrink-0">
                        {escala.status !== 'CONFIRMADO' && (
                          <button
                            type="button"
                            disabled={acaoEmAndamento === escala.id}
                            onClick={() => setConfirmacao({ escala, tipo: 'confirmar' })}
                            className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            <span>Confirmar Presença</span>
                          </button>
                        )}
                        {escala.status !== 'RECUSADO' && (
                          <button
                            type="button"
                            disabled={acaoEmAndamento === escala.id}
                            onClick={() => setConfirmacao({ escala, tipo: 'recusar' })}
                            className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                            <span>Recusar</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <Modal
        open={Boolean(confirmacao)}
        onClose={() => setConfirmacao(null)}
        title={
          confirmacao?.tipo === 'confirmar'
            ? 'Confirmar presença na escala'
            : 'Recusar alocação na escala'
        }
        subtitle={
          confirmacao
            ? `${confirmacao.escala.eventoTitulo} · ${confirmacao.escala.areaNome}`
            : undefined
        }
      >
        <div className="space-y-5">
          <p className="text-sm text-slate-600 leading-relaxed">
            {confirmacao?.tipo === 'confirmar'
              ? 'Ao confirmar, a liderança saberá que você estará disponível para servir neste horário.'
              : 'Ao recusar, o líder do ministério poderá providenciar um voluntário substituto para esta vaga.'}
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmacao(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={acaoEmAndamento !== null}
              onClick={executarAcao}
              className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors cursor-pointer ${
                confirmacao?.tipo === 'confirmar'
                  ? 'bg-emerald-700 hover:bg-emerald-800'
                  : 'bg-red-700 hover:bg-red-800'
              }`}
            >
              {confirmacao?.tipo === 'confirmar' ? 'Confirmar agora' : 'Confirmar recusa'}
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}
