import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { extractApiErrorMessage } from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import { mascararTelefone } from '../utils/telefone';
import type { PerfilUsuario } from '../types';

export function LoginPage() {
  const { isAuthenticated, login, demoLogin, getHomeRoute } = useAuth();
  const navigate = useNavigate();

  const [telefone, setTelefone] = useState('');
  const [senha, setSenha] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<PerfilUsuario | null>(null);

  if (isAuthenticated) {
    return <Navigate to={getHomeRoute()} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!telefone.trim() || !senha) {
      toast.error('Informe seu telefone e senha.');
      return;
    }

    setSubmitting(true);
    try {
      const logged = await login({ telefone: telefone.replace(/\D/g, ''), senha });
      toast.success('Acesso autorizado.');
      navigate(getHomeRoute(logged.perfil), { replace: true });
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Telefone ou senha inválidos.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (perfil: PerfilUsuario) => {
    setDemoLoading(perfil);
    try {
      const logged = await demoLogin(perfil);
      toast.success(`Sessão iniciada como ${perfil === 'ADMIN' ? 'Administrador' : perfil === 'LIDER' ? 'Líder' : 'Voluntário'}.`);
      navigate(getHomeRoute(logged.perfil), { replace: true });
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Não foi possível entrar no modo demonstração.'));
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Editorial left panel on desktop */}
      <div className="hidden lg:flex lg:w-1/2 bg-slate-900 text-white p-12 xl:p-16 flex-col justify-between">
        <div>
          <span className="text-xl font-bold tracking-tight">ServirEscala</span>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-4xl font-bold tracking-tight leading-tight text-balance">
            Organize as escalas da sua igreja com clareza e rodízio justo.
          </h1>
          <p className="text-slate-300 text-base leading-relaxed">
            Gerencie ministérios dinamicamente, evite conflitos de horário, respeite indisponibilidades e compartilhe a escala formatada no WhatsApp em segundos.
          </p>

          <div className="pt-4 border-t border-slate-800 grid grid-cols-3 gap-6">
            <div>
              <p className="text-lg font-semibold font-mono tabular-nums">3 perfis</p>
              <p className="text-xs text-slate-400 mt-0.5">Admin, Líder e Voluntário</p>
            </div>
            <div>
              <p className="text-lg font-semibold font-mono tabular-nums">Zero conflito</p>
              <p className="text-xs text-slate-400 mt-0.5">Bloqueio automático</p>
            </div>
            <div>
              <p className="text-lg font-semibold font-mono tabular-nums">1 clique</p>
              <p className="text-xs text-slate-400 mt-0.5">Resumo para WhatsApp</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Gestão ministerial para estacionamento, recepção, kids, mídia e qualquer nova área.
        </p>
      </div>

      {/* Login form column */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="mb-6">
            <p className="lg:hidden text-lg font-bold tracking-tight text-slate-900 mb-4">
              ServirEscala
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Entrar no sistema</h2>
            <p className="mt-1 text-sm text-slate-600">
              Use seu telefone e senha para consultar escalas ou administrar ministérios.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="telefone" className="block text-sm font-medium text-slate-700 mb-1.5">
                Celular
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="telefone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  value={telefone}
                  onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
                  maxLength={15}
                  placeholder="(11) 99999-9999"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="senha" className="block text-sm font-medium text-slate-700 mb-1.5">
                Senha
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="senha"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              <span>{submitting ? 'Entrando...' : 'Entrar'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Não tem conta?{' '}
            <Link to="/cadastro" className="font-semibold text-blue-700 hover:text-blue-800">
              Cadastre-se
            </Link>
          </p>

          <div className="mt-7 pt-6 border-t border-slate-200">
            <p className="text-xs font-medium text-slate-500 mb-3">
              Acesso rápido para testar os perfis
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { role: 'ADMIN', label: 'Admin' },
                  { role: 'LIDER', label: 'Líder' },
                  { role: 'VOLUNTARIO', label: 'Voluntário' },
                ] as const
              ).map((item) => (
                <button
                  key={item.role}
                  type="button"
                  disabled={demoLoading !== null}
                  onClick={() => handleDemoLogin(item.role)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {demoLoading === item.role ? 'Abrindo...' : item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
