import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Power, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { authService } from '../api/authService';
import { voluntarioService } from '../api/voluntarioService';
import { Layout } from '../components/Layout';
import type { PerfilUsuario, UsuarioResponse, VoluntarioResponse } from '../types';

const PERFIL_LABEL: Record<PerfilUsuario, string> = {
  ADMIN: 'Administrador',
  LIDER: 'Líder',
  VOLUNTARIO: 'Voluntário',
};

export function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<UsuarioResponse[]>([]);
  const [voluntarios, setVoluntarios] = useState<VoluntarioResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [perfil, setPerfil] = useState<PerfilUsuario>('VOLUNTARIO');
  const [voluntarioId, setVoluntarioId] = useState<string>('');

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const [listaUsuarios, listaVols] = await Promise.all([
        authService.listarUsuarios(),
        voluntarioService.listar(),
      ]);
      setUsuarios(listaUsuarios);
      setVoluntarios(listaVols);
    } catch {
      // Tratado no interceptor
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const voluntariosDisponiveis = voluntarios.filter(
    (v) => !usuarios.some((u) => u.voluntarioId === v.id),
  );

  const handleRegistrar = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const criado = await authService.registrar({
        email: email.trim(),
        senha,
        perfil,
        voluntarioId: voluntarioId ? Number(voluntarioId) : null,
      });
      setUsuarios((prev) => [...prev, criado]);
      setEmail('');
      setSenha('');
      setPerfil('VOLUNTARIO');
      setVoluntarioId('');
      toast.success(`Usuário ${criado.email} cadastrado com sucesso.`);
    } catch {
      // Tratado no interceptor
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (u: UsuarioResponse) => {
    try {
      const atualizado = await authService.atualizarStatusUsuario(u.id, !u.ativo);
      setUsuarios((prev) => prev.map((item) => (item.id === atualizado.id ? atualizado : item)));
      toast.success(
        atualizado.ativo ? `Acesso de ${atualizado.email} reativado.` : `Acesso de ${atualizado.email} desativado.`,
      );
    } catch {
      // Tratado no interceptor
    }
  };

  return (
    <Layout
      title="Usuários e Acessos"
      subtitle="Cadastre logins do sistema, defina o perfil de permissão e vincule contas aos voluntários."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulário de cadastro */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900">Novo usuário</h2>
          <p className="mt-1 text-sm text-slate-500">
            Contas com perfil Voluntário devem estar vinculadas a um cadastro de voluntário para responder escalas.
          </p>

          <form onSubmit={handleRegistrar} className="mt-5 space-y-4">
            <div>
              <label htmlFor="usr-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                E-mail de acesso
              </label>
              <input
                id="usr-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voluntario@igreja.org"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="usr-senha" className="block text-sm font-medium text-slate-700 mb-1.5">
                Senha inicial
              </label>
              <input
                id="usr-senha"
                type="password"
                required
                minLength={6}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label htmlFor="usr-perfil" className="block text-sm font-medium text-slate-700 mb-1.5">
                Perfil de permissão
              </label>
              <select
                id="usr-perfil"
                value={perfil}
                onChange={(e) => setPerfil(e.target.value as PerfilUsuario)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="VOLUNTARIO">Voluntário</option>
                <option value="LIDER">Líder de Ministério</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </div>

            <div>
              <label htmlFor="usr-vol" className="block text-sm font-medium text-slate-700 mb-1.5">
                Vincular a voluntário (opcional)
              </label>
              <select
                id="usr-vol"
                value={voluntarioId}
                onChange={(e) => setVoluntarioId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Sem vínculo de voluntário</option>
                {voluntariosDisponiveis.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.nome} ({v.email})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{saving ? 'Cadastrando...' : 'Criar conta de acesso'}</span>
            </button>
          </form>
        </section>

        {/* Lista de usuários */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Contas cadastradas</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {usuarios.length} {usuarios.length === 1 ? 'conta' : 'contas'}
            </span>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {usuarios.map((u) => (
                <div key={u.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{u.email}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">{PERFIL_LABEL[u.perfil]}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>
                        {u.voluntarioNome ? `Voluntário: ${u.voluntarioNome}` : 'Sem vínculo'}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className={u.ativo ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                        {u.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleStatus(u)}
                    title={u.ativo ? 'Desativar usuário' : 'Reativar usuário'}
                    aria-label={u.ativo ? `Desativar ${u.email}` : `Reativar ${u.email}`}
                    className={`p-2 rounded-lg transition-colors shrink-0 cursor-pointer ${
                      u.ativo
                        ? 'text-slate-500 hover:text-red-700 hover:bg-red-50'
                        : 'text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    <Power className="w-4 h-4" />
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
