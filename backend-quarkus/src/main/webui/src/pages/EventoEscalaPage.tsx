import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  MessageCircle,
  MessageSquareShare,
  RefreshCw,
  Trash2,
  UserPlus,
  Wand2,
} from 'lucide-react';
import { toast } from 'sonner';
import { areaService } from '../api/areaService';
import { escalaService } from '../api/escalaService';
import { eventoService } from '../api/eventoService';
import { voluntarioService } from '../api/voluntarioService';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { WhatsappShareModal } from '../components/WhatsappShareModal';
import type { AreaResponse, EscalaResponse, EventoResponse, VoluntarioResponse } from '../types';
import { formatarDataCompleta, formatarHorarioIntervalo, formatarTelefone } from '../utils/dateFormat';

export function EventoEscalaPage() {
  const { id } = useParams();
  const eventoId = Number(id);

  const [evento, setEvento] = useState<EventoResponse | null>(null);
  const [areas, setAreas] = useState<AreaResponse[]>([]);
  const [escalas, setEscalas] = useState<EscalaResponse[]>([]);
  const [voluntarios, setVoluntarios] = useState<VoluntarioResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [gerandoSugestao, setGerandoSugestao] = useState(false);

  // Modal de escalação manual
  const [modalEscalarArea, setModalEscalarArea] = useState<AreaResponse | null>(null);
  const [voluntarioSelecionadoId, setVoluntarioSelecionadoId] = useState('');
  const [salvandoAlocacao, setSalvandoAlocacao] = useState(false);

  // Modal de substituição
  const [escalaParaSubstituir, setEscalaParaSubstituir] = useState<EscalaResponse | null>(null);
  const [substitutoId, setSubstitutoId] = useState('');
  const [salvandoSubstituicao, setSalvandoSubstituicao] = useState(false);

  // Modal WhatsApp
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [whatsappTexto, setWhatsappTexto] = useState('');
  const [whatsappLoading, setWhatsappLoading] = useState(false);

  const carregarTudo = useCallback(async () => {
    if (!Number.isInteger(eventoId) || eventoId <= 0) return;
    setLoading(true);
    try {
      const [ev, listaAreas, listaEscalas, listaVols] = await Promise.all([
        eventoService.buscarPorId(eventoId),
        areaService.listar(true),
        escalaService.listarPorEvento(eventoId),
        voluntarioService.listar({ apenasAtivos: true }),
      ]);
      setEvento(ev);
      setAreas(listaAreas);
      setEscalas(listaEscalas);
      setVoluntarios(listaVols);
    } catch {
      // Tratado no interceptor
    } finally {
      setLoading(false);
    }
  }, [eventoId]);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  const abrirEscalarManual = (area: AreaResponse) => {
    setModalEscalarArea(area);
    setVoluntarioSelecionadoId(voluntarios.length > 0 ? String(voluntarios[0].id) : '');
  };

  const handleEscalarManual = async (e: FormEvent) => {
    e.preventDefault();
    if (!modalEscalarArea || !voluntarioSelecionadoId) {
      toast.error('Selecione um voluntário.');
      return;
    }
    setSalvandoAlocacao(true);
    try {
      const nova = await escalaService.criar({
        eventoId,
        areaId: modalEscalarArea.id,
        voluntarioId: Number(voluntarioSelecionadoId),
      });
      setEscalas((prev) => [...prev, nova]);
      toast.success(`${nova.voluntarioNome} escalado(a) em ${nova.areaNome}.`);
      setModalEscalarArea(null);
    } catch {
      // Erro de conflito/indisponibilidade/aptidão exibido pelo interceptor
    } finally {
      setSalvandoAlocacao(false);
    }
  };

  const handleGerarSugestao = async () => {
    setGerandoSugestao(true);
    try {
      const res = await escalaService.gerarSugestao(eventoId);
      if (res.totalAlocacoesCriadas > 0) {
        toast.success(
          `Rodízio aplicado: ${res.totalAlocacoesCriadas} ${
            res.totalAlocacoesCriadas === 1 ? 'vaga preenchida' : 'vagas preenchidas'
          } automaticamente.`,
        );
        const atualizadas = await escalaService.listarPorEvento(eventoId);
        setEscalas(atualizadas);
      } else {
        toast.info(
          'Nenhuma nova alocação disponível (vagas preenchidas ou voluntários indisponíveis/em conflito).',
        );
      }
    } catch {
      // Tratado no interceptor
    } finally {
      setGerandoSugestao(false);
    }
  };

  const abrirSubstituicao = (escala: EscalaResponse) => {
    setEscalaParaSubstituir(escala);
    const candidatos = voluntarios.filter((v) => v.id !== escala.voluntarioId);
    setSubstitutoId(candidatos.length > 0 ? String(candidatos[0].id) : '');
  };

  const handleSubstituir = async (e: FormEvent) => {
    e.preventDefault();
    if (!escalaParaSubstituir || !substitutoId) {
      toast.error('Selecione o voluntário substituto.');
      return;
    }
    setSalvandoSubstituicao(true);
    try {
      await escalaService.substituir(escalaParaSubstituir.id, {
        novoVoluntarioId: Number(substitutoId),
      });
      const atualizadas = await escalaService.listarPorEvento(eventoId);
      setEscalas(atualizadas);
      toast.success('Substituição registrada com sucesso.');
      setEscalaParaSubstituir(null);
    } catch {
      // Tratado no interceptor
    } finally {
      setSalvandoSubstituicao(false);
    }
  };

  const handleConfirmarDireto = async (escalaId: number) => {
    try {
      const atualizada = await escalaService.confirmar(escalaId);
      setEscalas((prev) => prev.map((e) => (e.id === atualizada.id ? atualizada : e)));
      toast.success('Presença confirmada.');
    } catch {
      // Tratado no interceptor
    }
  };

  const handleRemover = async (escalaId: number) => {
    try {
      await escalaService.excluir(escalaId);
      setEscalas((prev) => prev.filter((e) => e.id !== escalaId));
      toast.success('Alocação removida da escala.');
    } catch {
      // Tratado no interceptor
    }
  };

  const montarLinkLembrete = (escala: EscalaResponse): string => {
    const digitos = escala.voluntarioTelefone.replace(/\D/g, '');
    const telefoneWa = digitos.startsWith('55') ? digitos : `55${digitos}`;
    const data = formatarDataCompleta(escala.eventoDataHoraInicio);
    const horario = formatarHorarioIntervalo(escala.eventoDataHoraInicio, escala.eventoDataHoraFim);
    const mensagem =
      `Olá, ${escala.voluntarioNome}! Lembrete da sua escala:\n` +
      `📅 ${escala.eventoTitulo}\n` +
      `🗓️ ${data} · ${horario}\n` +
      `🙋 Área: ${escala.areaNome}\n\n` +
      `Contamos com você! Se não puder comparecer, avise com antecedência. Deus abençoe!`;
    return `https://wa.me/${telefoneWa}?text=${encodeURIComponent(mensagem)}`;
  };

  const handleAbrirWhatsApp = async () => {
    setWhatsappOpen(true);
    setWhatsappLoading(true);
    try {
      const texto = await escalaService.obterTextoWhatsApp(eventoId);
      setWhatsappTexto(texto);
    } catch {
      setWhatsappOpen(false);
    } finally {
      setWhatsappLoading(false);
    }
  };

  const totalVagas = areas.reduce((acc, a) => acc + a.vagasPadraoPorEvento, 0);
  const totalPreenchidas = escalas.filter(
    (e) => e.status === 'PENDENTE' || e.status === 'CONFIRMADO',
  ).length;
  const totalConfirmadas = escalas.filter((e) => e.status === 'CONFIRMADO').length;

  const voluntariosParaModal = modalEscalarArea ? voluntarios : [];

  const voluntariosParaSubstituicao = escalaParaSubstituir
    ? voluntarios.filter((v) => v.id !== escalaParaSubstituir.voluntarioId)
    : [];

  return (
    <Layout
      title={evento ? evento.titulo : 'Montagem de Escala'}
      subtitle={
        evento
          ? `${formatarDataCompleta(evento.dataHoraInicio)} · ${formatarHorarioIntervalo(
              evento.dataHoraInicio,
              evento.dataHoraFim,
            )}`
          : 'Carregando detalhes do evento...'
      }
      action={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={gerandoSugestao || loading}
            onClick={handleGerarSugestao}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            <span>
              {gerandoSugestao ? 'Gerando rodízio...' : 'Gerar Sugestão Automática (Rodízio)'}
            </span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleAbrirWhatsApp}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <MessageSquareShare className="w-4 h-4" />
            <span>Copiar Escala para WhatsApp</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Barra contextual superior */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link
            to="/eventos"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para eventos</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 font-mono tabular-nums">
            <span>
              Vagas preenchidas: <strong className="text-slate-900">{totalPreenchidas}/{totalVagas}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              Confirmados: <strong className="text-emerald-700">{totalConfirmadas}</strong>
            </span>
          </div>
        </div>

        {evento?.observacoes && (
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 text-sm text-slate-600">
            <span className="font-medium text-slate-900">Observações do culto:</span>{' '}
            {evento.observacoes}
          </div>
        )}

        {/* Grade de áreas/ministérios */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-52 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {areas.map((area) => {
              const escalasArea = escalas.filter((e) => e.areaId === area.id);
              const ativasArea = escalasArea.filter(
                (e) => e.status === 'PENDENTE' || e.status === 'CONFIRMADO',
              );
              const completa = ativasArea.length >= area.vagasPadraoPorEvento;

              return (
                <section
                  key={area.id}
                  className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
                >
                  <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-slate-900 truncate">
                        {area.nome}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                        <span className={completa ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                          {ativasArea.length}/{area.vagasPadraoPorEvento} vagas preenchidas
                        </span>
                        {area.descricao && (
                          <>
                            <span aria-hidden="true" className="mx-1.5 text-slate-300">
                              ·
                            </span>
                            <span className="font-sans">{area.descricao}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => abrirEscalarManual(area)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Escalar</span>
                    </button>
                  </div>

                  <div className="flex-1 divide-y divide-slate-100">
                    {escalasArea.length === 0 ? (
                      <div className="px-5 py-8 text-center text-sm text-slate-500">
                        Nenhum voluntário escalado nesta área ainda.
                      </div>
                    ) : (
                      escalasArea.map((escala) => (
                        <div
                          key={escala.id}
                          className={`px-5 py-3.5 flex items-center justify-between gap-3 ${
                            escala.status === 'SUBSTITUIDO' ? 'opacity-60 bg-slate-50/70' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 truncate">
                              {escala.voluntarioNome}
                            </p>
                            <p className="text-xs text-slate-500 font-mono tabular-nums">
                              {formatarTelefone(escala.voluntarioTelefone)}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <StatusBadge status={escala.status} />

                            {escala.status === 'PENDENTE' && (
                              <button
                                type="button"
                                onClick={() => handleConfirmarDireto(escala.id)}
                                title="Marcar como confirmado"
                                aria-label={`Confirmar ${escala.voluntarioNome}`}
                                className="p-2 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                            )}

                            {escala.status !== 'SUBSTITUIDO' && (
                              <a
                                href={montarLinkLembrete(escala)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Enviar lembrete pelo WhatsApp"
                                aria-label={`Lembrar ${escala.voluntarioNome} pelo WhatsApp`}
                                className="p-2 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                            )}

                            {escala.status !== 'SUBSTITUIDO' && (
                              <button
                                type="button"
                                onClick={() => abrirSubstituicao(escala)}
                                title="Substituir voluntário"
                                aria-label={`Substituir ${escala.voluntarioNome}`}
                                className="p-2 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <RefreshCw className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleRemover(escala.id)}
                              title="Remover da escala"
                              aria-label={`Remover ${escala.voluntarioNome}`}
                              className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Escalação Manual */}
      <Modal
        open={Boolean(modalEscalarArea)}
        onClose={() => setModalEscalarArea(null)}
        title={`Escalar voluntário — ${modalEscalarArea?.nome ?? ''}`}
        subtitle="Apenas voluntários ativos são listados."
      >
        {voluntariosParaModal.length === 0 ? (
          <div className="py-4 text-sm text-slate-600">
            Nenhum voluntário ativo cadastrado. Cadastre voluntários em{' '}
            <Link to="/voluntarios" className="text-blue-700 font-medium underline">
              Voluntários
            </Link>
            .
          </div>
        ) : (
          <form onSubmit={handleEscalarManual} className="space-y-4">
            <div>
              <label htmlFor="select-vol" className="block text-sm font-medium text-slate-700 mb-1.5">
                Voluntário
              </label>
              <select
                id="select-vol"
                required
                value={voluntarioSelecionadoId}
                onChange={(e) => setVoluntarioSelecionadoId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {voluntariosParaModal.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.nome} ({v.email})
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-slate-500">
                O sistema validará automaticamente conflitos de horário e indisponibilidades.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalEscalarArea(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvandoAlocacao}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {salvandoAlocacao ? 'Escalando...' : 'Confirmar escalação'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Substituição */}
      <Modal
        open={Boolean(escalaParaSubstituir)}
        onClose={() => setEscalaParaSubstituir(null)}
        title="Registrar substituição"
        subtitle={
          escalaParaSubstituir
            ? `Substituir ${escalaParaSubstituir.voluntarioNome} em ${escalaParaSubstituir.areaNome}`
            : undefined
        }
      >
        {voluntariosParaSubstituicao.length === 0 ? (
          <div className="py-4 text-sm text-slate-600">
            Não há outro voluntário ativo disponível no momento.
          </div>
        ) : (
          <form onSubmit={handleSubstituir} className="space-y-4">
            <div>
              <label htmlFor="select-sub" className="block text-sm font-medium text-slate-700 mb-1.5">
                Novo voluntário substituto
              </label>
              <select
                id="select-sub"
                required
                value={substitutoId}
                onChange={(e) => setSubstitutoId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {voluntariosParaSubstituicao.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.nome} ({v.email})
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-slate-500">
                A alocação anterior será marcada como Substituído e uma nova alocação Pendente será criada.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEscalaParaSubstituir(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvandoSubstituicao}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {salvandoSubstituicao ? 'Substituindo...' : 'Confirmar substituição'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal WhatsApp */}
      <WhatsappShareModal
        open={whatsappOpen}
        onClose={() => setWhatsappOpen(false)}
        texto={whatsappTexto}
        loading={whatsappLoading}
        eventoTitulo={evento?.titulo ?? ''}
      />
    </Layout>
  );
}
