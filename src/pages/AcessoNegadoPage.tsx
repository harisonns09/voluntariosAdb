import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function AcessoNegadoPage() {
  const { getHomeRoute } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
        <div className="w-12 h-12 mx-auto rounded-lg bg-red-50 text-red-700 flex items-center justify-center mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Acesso negado</h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Seu perfil de acesso não tem permissão para visualizar esta página. Caso precise de acesso adicional, fale com um administrador da igreja.
        </p>
        <div className="mt-6">
          <Link
            to={getHomeRoute()}
            className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            Voltar para o início
          </Link>
        </div>
      </div>
    </div>
  );
}
