import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { indisponibilidadeService } from '../api/indisponibilidadeService';
import { voluntarioService } from '../api/voluntarioService';
import { Layout } from '../components/Layout';
import { useAuth } from '../contexts/AuthContext';
import type { IndisponibilidadeResponse, VoluntarioResponse } from '../types';
import { deInputDateTimeLocalParaIso, formatarDataHoraCurta } from '../utils/dateFormat';

export function IndisponibilidadesPage() {
  const { user } = useAuth();
  const isGestor = user?.perfil === 'ADMIN' || user?.perfil === 'LIDER';

  const [itens, setItens] = useState<IndisponibilidadeResponse[]>([]);
  const [voluntarios, setVoluntarios] = useState<VoluntarioResponse[]>([]);
  const [loading, setLoading] = useState(true);

  const [voluntarioId, setVoluntarioId] = useState<string>(
    user?.voluntarioId ? String(user.voluntarioId) : '',
  );
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [motivo, setMotivo] = useState('');
  const [saving, setSaving] = useState(false);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const [listaInd, listaVol] = await Promise.all([
        indisponibilidadeService.listar(),
        isGestor ? voluntarioService.listar({ apenasAtivos: true }) : Promise.resolve([]),
      ]);
      setItens(listaInd);
      setVoluntarios(listaVol);
      if (isGestor && !user?.voluntarioId && listaVol.length > 0) {
        setVoluntarioId((prev) => prev || String(listaVol[0].id));
      }
    } catch {
      // Tratado no interceptor
    } finally {
      setLoading(false);
    }
  }, [isGestor, user?.voluntarioId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handleCriar = async (e: FormEvent) => {
    e.preventDefault();
    if (!dataInicio || !dataFim || !motivo.trim()) {
      toast.error('Preencha data de início, data de término e motivo.');
      return;
    }

    setSaving(true);
    try {
      const criada = await indisponibilidadeService.criar({
        voluntarioId: isGestor ? Number(voluntarioId) : user?.voluntarioId,
        dataInicio: deInputDateTimeLocalParaIso(dataInicio),
        dataFim: deInputDateTimeLocalParaIso(dataFim),
        motivo: motivo.trim(),
      });
      setItens((prev) => [criada, ...prev]);
      setDataInicio('');
      setDataFim('');
      setMotivo('');
      toast.success('Período de indisponibilidade registrado.');
    } catch {
      // Tratado no interceptor
    } finally {
      setSaving(false);
    }
  };

  const handleExcluir = async (id: number) => {
    try {
      await indisponibilidadeService.excluir(id);
      setItens((prev) => prev.filter((item) => item.id !== id));
      toast.success('Indisponibilidade removida.');
    } catch {
      // Tratado no interceptor
    }
  };

  return (
    <Layout
      title={isGestor ? 'Indisponibilidades' : 'Minhas Indisponibilidades'}
      subtitle="Informe datas em que você não poderá servir para bloquear agendamentos automáticos e manuais."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulário */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900">Registrar indisponibilidade</h2>
          <p className="mt-1 text-sm text-slate-500">
            Qualquer culto dentro deste intervalo ficará bloqueado para escalação.
          </p>

          <form onSubmit={handleCriar} className="mt-5 space-y-4">
            {isGestor && (
              <div>
                <label htmlFor="voluntario" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Voluntário
                </label>
                <select
                  id="voluntario"
                  required
                  value={voluntarioId}
                  onChange={(e) => setVoluntarioId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">Selecione um voluntário</option>
                  {voluntarios.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nome}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="dataInicio" className="block text-sm font-medium text-slate-700 mb-1.5">
                Início
              </label>
              <input
                id="dataInicio"
                type="datetime-local"
                required
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="dataFim" className="block text-sm font-medium text-slate-700 mb-1.5">
                Término
              </label>
              <input
                id="dataFim"
                type="datetime-local"
                required
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="motivo" className="block text-sm font-medium text-slate-700 mb-1.5">
                Motivo
              </label>
              <textarea
                id="motivo"
                rows={3}
                required
                maxLength={400}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Ex: Viagem em família, compromisso profissional, saúde..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{saving ? 'Salvando...' : 'Adicionar indisponibilidade'}</span>
            </button>
          </form>
        </section>

        {/* Listagem */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Períodos registrados</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {itens.length} {itens.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-16 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : itens.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900">Nenhuma indisponibilidade cadastrada</p>
              <p className="mt-1 text-sm text-slate-500">
                Use o formulário ao lado para avisar a liderança sobre datas em que não poderá servir.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {itens.map((item) => (
                <div key={item.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold text-slate-900">{item.voluntarioNome}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-xs text-slate-600">
                        {formatarDataHoraCurta(item.dataInicio)} até {formatarDataHoraCurta(item.dataFim)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600">{item.motivo}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleExcluir(item.id)}
                    aria-label="Excluir indisponibilidade"
                    className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
