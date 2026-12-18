import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Search, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { areaService } from '../api/areaService';
import { voluntarioService } from '../api/voluntarioService';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import type { AreaResponse, VoluntarioResponse } from '../types';
import { formatarTelefone } from '../utils/dateFormat';

export function VoluntariosPage() {
  const [voluntarios, setVoluntarios] = useState<VoluntarioResponse[]>([]);
  const [areas, setAreas] = useState<AreaResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [filtroAreaId, setFiltroAreaId] = useState<string>('');

  const [modalAberto, setModalAberto] = useState(false);
  const [editando, setEditando] = useState<VoluntarioResponse | null>(null);
  const [saving, setSaving] = useState(false);

  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [ativo, setAtivo] = useState(true);
  const [areasIds, setAreasIds] = useState<number[]>([]);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const [listaVols, listaAreas] = await Promise.all([
        voluntarioService.listar(),
        areaService.listar(),
      ]);
      setVoluntarios(listaVols);
      setAreas(listaAreas);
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
    setTelefone('');
    setEmail('');
    setAtivo(true);
    setAreasIds([]);
    setModalAberto(true);
  };

  const abrirEdicao = (v: VoluntarioResponse) => {
    setEditando(v);
    setNome(v.nome);
    setTelefone(v.telefone);
    setEmail(v.email);
    setAtivo(v.ativo);
    setAreasIds(v.areasAptas.map((a) => a.id));
    setModalAberto(true);
  };

  const toggleArea = (areaId: number) => {
    setAreasIds((prev) =>
      prev.includes(areaId) ? prev.filter((id) => id !== areaId) : [...prev, areaId],
    );
  };

  const handleSalvar = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        nome: nome.trim(),
        telefone: telefone.trim(),
        email: email.trim(),
        ativo,
        areasIds,
      };
      if (editando) {
        const atualizado = await voluntarioService.atualizar(editando.id, payload);
        setVoluntarios((prev) => prev.map((v) => (v.id === atualizado.id ? atualizado : v)));
        toast.success('Voluntário atualizado com sucesso.');
      } else {
        const criado = await voluntarioService.criar(payload);
        setVoluntarios((prev) =>
          [...prev, criado].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
        );
        toast.success('Voluntário cadastrado com sucesso.');
      }
      setModalAberto(false);
    } catch {
      // Tratado no interceptor
    } finally {
      setSaving(false);
    }
  };

  const handleDesativar = async (v: VoluntarioResponse) => {
    try {
      await voluntarioService.desativar(v.id);
      setVoluntarios((prev) =>
        prev.map((item) => (item.id === v.id ? { ...item, ativo: false } : item)),
      );
      toast.success(`${v.nome} foi desativado.`);
    } catch {
      // Tratado no interceptor
    }
  };

  const filtrados = voluntarios.filter((v) => {
    const q = busca.trim().toLowerCase();
    const matchBusca =
      !q || v.nome.toLowerCase().includes(q) || v.email.toLowerCase().includes(q);
    const matchArea = !filtroAreaId || v.areasAptas.some((a) => String(a.id) === filtroAreaId);
    return matchBusca && matchArea;
  });

  return (
    <Layout
      title="Voluntários"
      subtitle="Cadastre membros da equipe e defina em quais ministérios cada voluntário está apto a servir."
      action={
        <button
          type="button"
          onClick={abrirCriacao}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Novo voluntário</span>
        </button>
      }
    >
      <div className="space-y-5">
        {/* Filtros */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome ou e-mail..."
              className="w-full pl-10 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            aria-label="Filtrar por área"
            value={filtroAreaId}
            onChange={(e) => setFiltroAreaId(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="">Todas as áreas</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
        </div>

        {/* Tabela responsiva */}
        {loading ? (
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
        ) : filtrados.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <p className="text-base font-medium text-slate-900">Nenhum voluntário encontrado</p>
            <p className="mt-1 text-sm text-slate-500">
              Ajuste os filtros ou cadastre um novo voluntário.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-5">Voluntário</th>
                    <th className="py-3 px-5">WhatsApp</th>
                    <th className="py-3 px-5">Áreas aptas</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filtrados.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-900">{v.nome}</p>
                        <p className="text-xs text-slate-500">{v.email}</p>
                      </td>
                      <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {formatarTelefone(v.telefone)}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600">
                        {v.areasAptas.length > 0 ? (
                          v.areasAptas.map((a) => a.nome).join(' · ')
                        ) : (
                          <span className="text-slate-400">Nenhuma área vinculada</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            v.ativo ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {v.ativo ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => abrirEdicao(v)}
                            aria-label={`Editar ${v.nome}`}
                            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {v.ativo && (
                            <button
                              type="button"
                              onClick={() => handleDesativar(v)}
                              aria-label={`Desativar ${v.nome}`}
                              className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <UserX className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={modalAberto}
        onClose={() => setModalAberto(false)}
        title={editando ? 'Editar voluntário' : 'Novo voluntário'}
        subtitle="Selecione todas as áreas em que este voluntário está apto a atuar."
      >
        <form onSubmit={handleSalvar} className="space-y-4">
          <div>
            <label htmlFor="vol-nome" className="block text-sm font-medium text-slate-700 mb-1.5">
              Nome completo
            </label>
            <input
              id="vol-nome"
              type="text"
              required
              maxLength={160}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vol-tel" className="block text-sm font-medium text-slate-700 mb-1.5">
                Telefone (WhatsApp)
              </label>
              <input
                id="vol-tel"
                type="text"
                required
                maxLength={30}
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="5511999990000"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label htmlFor="vol-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                E-mail
              </label>
              <input
                id="vol-email"
                type="email"
                required
                maxLength={180}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 mb-2">Áreas aptas</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {areas.map((area) => {
                const selecionada = areasIds.includes(area.id);
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => toggleArea(area.id)}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                      selecionada
                        ? 'bg-blue-50 border-blue-600 text-blue-800'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{area.nome}</span>
                    {selecionada && <Check className="w-4 h-4 shrink-0 text-blue-700" />}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span className="text-sm text-slate-700">Voluntário ativo para escalações</span>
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
              {saving ? 'Salvando...' : editando ? 'Salvar alterações' : 'Cadastrar voluntário'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
