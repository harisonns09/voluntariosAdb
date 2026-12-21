import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Eye, EyeOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { eventoService } from '../api/eventoService';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { useAuth } from '../contexts/AuthContext';
import type { EventoResponse } from '../types';
import {
  deInputDateTimeLocalParaIso,
  formatarDataCompleta,
  formatarHorarioIntervalo,
  paraInputDateTimeLocal,
} from '../utils/dateFormat';

export function EventosPage() {
  const { user } = useAuth();
  const isAdmin = user?.perfil === 'ADMIN';

  const [eventos, setEventos] = useState<EventoResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<EventoResponse | null>(null);
  const [saving, setSaving] = useState(false);

  const [titulo, setTitulo] = useState('');
  const [dataHoraInicio, setDataHoraInicio] = useState('');
  const [dataHoraFim, setDataHoraFim] = useState('');
  const [observacoes, setObservacoes] = useState('');

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const dados = await eventoService.listar();
      setEventos(dados);
    } catch {
      // Tratado no interceptor
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const abrirCriacao = () => {
    setEditando(null);
    setTitulo('');
    setDataHoraInicio('');
    setDataHoraFim('');
    setObservacoes('');
    setModalAberto(true);
  };

  const abrirEdicao = (ev: EventoResponse) => {
    setEditando(ev);
    setTitulo(ev.titulo);
    setDataHoraInicio(paraInputDateTimeLocal(ev.dataHoraInicio));
    setDataHoraFim(paraInputDateTimeLocal(ev.dataHoraFim));
    setObservacoes(ev.observacoes ?? '');
    setModalAberto(true);
  };

  const handleSalvar = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        titulo: titulo.trim(),
        dataHoraInicio: deInputDateTimeLocalParaIso(dataHoraInicio),
        dataHoraFim: deInputDateTimeLocalParaIso(dataHoraFim),
        observacoes: observacoes.trim() || null,
      };
      if (editando) {
        const atualizado = await eventoService.atualizar(editando.id, payload);
        setEventos((prev) => prev.map((item) => (item.id === atualizado.id ? atualizado : item)));
        toast.success('Evento atualizado com sucesso.');
      } else {
        const criado = await eventoService.criar(payload);
        setEventos((prev) =>
          [...prev, criado].sort(
            (a, b) => new Date(a.dataHoraInicio).getTime() - new Date(b.dataHoraInicio).getTime(),
          ),
        );
        toast.success('Evento criado com sucesso.');
      }
      setModalAberto(false);
    } catch {
      // Tratado no interceptor
    } finally {
      setSaving(false);
    }
  };

  const handleExcluir = async (ev: EventoResponse) => {
    try {
      await eventoService.excluir(ev.id);
      setEventos((prev) => prev.filter((item) => item.id !== ev.id));
      toast.success('Evento removido.');
    } catch {
      // Tratado no interceptor
    }
  };

  const handleAlternarVisibilidade = async (ev: EventoResponse) => {
    try {
      const atualizado = await eventoService.alterarVisibilidade(ev.id, !ev.visivel);
      setEventos((prev) => prev.map((item) => (item.id === atualizado.id ? atualizado : item)));
      toast.success(atualizado.visivel ? 'Evento liberado para voluntários.' : 'Evento ocultado para voluntários.');
    } catch {
      // Tratado no interceptor
    }
  };

  const eventosFiltrados = eventos.filter((e) =>
    e.titulo.toLowerCase().includes(busca.trim().toLowerCase()),
  );

  return (
    <Layout
      title="Eventos e Cultos"
      subtitle="Cadastre programações e gerencie a montagem da escala de cada ministério."
      action={
        <button
          type="button"
          onClick={abrirCriacao}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Novo evento</span>
        </button>
      }
    >
      <div className="space-y-5">
        {/* Busca */}
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Filtrar eventos por título..."
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : eventosFiltrados.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <CalendarDays className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <p className="text-base font-medium text-slate-900">Nenhum evento cadastrado</p>
            <p className="mt-1 text-sm text-slate-500">
              Crie o próximo culto ou programação para começar a escalar os voluntários.
            </p>
            <button
              type="button"
              onClick={abrirCriacao}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Criar primeiro evento</span>
            </button>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
            {eventosFiltrados.map((ev) => {
              const passado = new Date(ev.dataHoraFim).getTime() < Date.now();
              return (
                <div
                  key={ev.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-base font-semibold text-slate-900">{ev.titulo}</h2>
                      {passado && (
                        <span className="text-xs text-slate-400 font-medium">Realizado</span>
                      )}
                      {!ev.visivel && (
                        <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium">
                          Oculto para voluntários
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 font-mono tabular-nums">
                      <span>{formatarDataCompleta(ev.dataHoraInicio)}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>{formatarHorarioIntervalo(ev.dataHoraInicio, ev.dataHoraFim)}</span>
                    </div>
                    {ev.observacoes && (
                      <p className="text-sm text-slate-500 line-clamp-2 pt-0.5">{ev.observacoes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAlternarVisibilidade(ev)}
                      aria-label={ev.visivel ? `Ocultar ${ev.titulo}` : `Exibir ${ev.titulo}`}
                      title={ev.visivel ? 'Ocultar para voluntários' : 'Liberar para voluntários'}
                      className="p-2.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      {ev.visivel ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => abrirEdicao(ev)}
                      aria-label={`Editar ${ev.titulo}`}
                      className="p-2.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleExcluir(ev)}
                        aria-label={`Excluir ${ev.titulo}`}
                        className="p-2.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <Link
                      to={`/eventos/${ev.id}/escala`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <span>Montar escala</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={modalAberto}
        onClose={() => setModalAberto(false)}
        title={editando ? 'Editar evento' : 'Novo evento'}
        subtitle="Informe o título, horário e orientações gerais para os voluntários."
      >
        <form onSubmit={handleSalvar} className="space-y-4">
          <div>
            <label htmlFor="ev-titulo" className="block text-sm font-medium text-slate-700 mb-1.5">
              Título do evento
            </label>
            <input
              id="ev-titulo"
              type="text"
              required
              maxLength={200}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex: Culto de Domingo - Noite"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ev-inicio" className="block text-sm font-medium text-slate-700 mb-1.5">
                Início
              </label>
              <input
                id="ev-inicio"
                type="datetime-local"
                required
                value={dataHoraInicio}
                onChange={(e) => setDataHoraInicio(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="ev-fim" className="block text-sm font-medium text-slate-700 mb-1.5">
                Término
              </label>
              <input
                id="ev-fim"
                type="datetime-local"
                required
                value={dataHoraFim}
                onChange={(e) => setDataHoraFim(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-obs" className="block text-sm font-medium text-slate-700 mb-1.5">
              Observações (opcional)
            </label>
            <textarea
              id="ev-obs"
              rows={3}
              maxLength={1000}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Ex: Chegar 30 minutos antes para oração da equipe."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalAberto(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar evento'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
