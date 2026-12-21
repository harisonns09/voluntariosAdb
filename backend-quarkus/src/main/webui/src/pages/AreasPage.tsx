import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Layers, Pencil, Plus, Power } from 'lucide-react';
import { toast } from 'sonner';
import { areaService } from '../api/areaService';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { useAuth } from '../contexts/AuthContext';
import type { AreaResponse } from '../types';

export function AreasPage() {
  const { user } = useAuth();
  const isAdmin = user?.perfil === 'ADMIN';

  const [areas, setAreas] = useState<AreaResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<AreaResponse | null>(null);
  const [saving, setSaving] = useState(false);

  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [vagasPadraoPorEvento, setVagasPadraoPorEvento] = useState(2);
  const [ativo, setAtivo] = useState(true);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const dados = await areaService.listar();
      setAreas(dados);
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
    setNome('');
    setDescricao('');
    setVagasPadraoPorEvento(2);
    setAtivo(true);
    setModalAberto(true);
  };

  const abrirEdicao = (area: AreaResponse) => {
    setEditando(area);
    setNome(area.nome);
    setDescricao(area.descricao ?? '');
    setVagasPadraoPorEvento(area.vagasPadraoPorEvento);
    setAtivo(area.ativo);
    setModalAberto(true);
  };

  const handleSalvar = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        nome: nome.trim(),
        descricao: descricao.trim() || null,
        vagasPadraoPorEvento: Number(vagasPadraoPorEvento),
        ativo,
      };
      if (editando) {
        const atualizada = await areaService.atualizar(editando.id, payload);
        setAreas((prev) => prev.map((a) => (a.id === atualizada.id ? atualizada : a)));
        toast.success('Área atualizada com sucesso.');
      } else {
        const criada = await areaService.criar(payload);
        setAreas((prev) =>
          [...prev, criada].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
        );
        toast.success('Nova área cadastrada com sucesso.');
      }
      setModalAberto(false);
    } catch {
      // Tratado no interceptor
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAtivo = async (area: AreaResponse) => {
    try {
      const atualizada = await areaService.atualizar(area.id, {
        nome: area.nome,
        descricao: area.descricao,
        vagasPadraoPorEvento: area.vagasPadraoPorEvento,
        ativo: !area.ativo,
      });
      setAreas((prev) => prev.map((a) => (a.id === atualizada.id ? atualizada : a)));
      toast.success(atualizada.ativo ? `${atualizada.nome} reativada.` : `${atualizada.nome} desativada.`);
    } catch {
      // Tratado no interceptor
    }
  };

  return (
    <Layout
      title="Áreas e Ministérios"
      subtitle={
        isAdmin
          ? 'Cadastre e gerencie dinamicamente os ministérios e setores de serviço da igreja.'
          : 'Consulte os ministérios ativos e a quantidade padrão de vagas por evento.'
      }
      action={
        isAdmin ? (
          <button
            type="button"
            onClick={abrirCriacao}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova área</span>
          </button>
        ) : undefined
      }
    >
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : areas.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Layers className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="text-base font-medium text-slate-900">Nenhuma área cadastrada</p>
          <p className="mt-1 text-sm text-slate-500">
            Cadastre ministérios como Estacionamento, Kids, Recepção ou Mídia.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {areas.map((area) => (
            <article
              key={area.id}
              className={`bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 ${
                area.ativo ? '' : 'opacity-65'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-semibold text-slate-900">{area.nome}</h2>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      area.ativo ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {area.ativo ? 'Ativa' : 'Inativa'}
                  </span>
                </div>
                {area.descricao && (
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{area.descricao}</p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {area.vagasPadraoPorEvento}{' '}
                  {area.vagasPadraoPorEvento === 1 ? 'vaga padrão / evento' : 'vagas padrão / evento'}
                </span>

                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => abrirEdicao(area)}
                      aria-label={`Editar ${area.nome}`}
                      className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleAtivo(area)}
                      title={area.ativo ? 'Desativar área' : 'Reativar área'}
                      aria-label={area.ativo ? `Desativar ${area.nome}` : `Reativar ${area.nome}`}
                      className={`p-2 rounded-lg transition-colors cursor-pointer ${
                        area.ativo
                          ? 'text-slate-500 hover:text-red-700 hover:bg-red-50'
                          : 'text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalAberto}
        onClose={() => setModalAberto(false)}
        title={editando ? 'Editar área / ministério' : 'Nova área / ministério'}
        subtitle="Novas áreas ficam imediatamente disponíveis para vínculo de voluntários e escalas."
      >
        <form onSubmit={handleSalvar} className="space-y-4">
          <div>
            <label htmlFor="area-nome" className="block text-sm font-medium text-slate-700 mb-1.5">
              Nome da área
            </label>
            <input
              id="area-nome"
              type="text"
              required
              maxLength={120}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Mídia, Recepção, Estacionamento de Baixo..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="area-desc" className="block text-sm font-medium text-slate-700 mb-1.5">
              Descrição
            </label>
            <textarea
              id="area-desc"
              rows={3}
              maxLength={500}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Responsabilidades principais desta equipe durante os cultos."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="area-vagas" className="block text-sm font-medium text-slate-700 mb-1.5">
              Vagas padrão por evento
            </label>
            <input
              id="area-vagas"
              type="number"
              min={1}
              max={50}
              required
              value={vagasPadraoPorEvento}
              onChange={(e) => setVagasPadraoPorEvento(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span className="text-sm text-slate-700">Área ativa nas escalas</span>
          </label>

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
              {saving ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar área'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
