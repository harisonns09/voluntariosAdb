import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, Phone, User } from 'lucide-react';
import { toast } from 'sonner';
import { authService } from '../api/authService';
import { extractApiErrorMessage } from '../api/client';
import { mascararTelefone } from '../utils/telefone';

const inputClass =
  'w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600';


export function CadastroPage() {
  const navigate = useNavigate();

  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!nome.trim() || !telefone.trim() || !email.trim() || !senha) {
      toast.error('Preencha todos os campos.');
      return;
    }
    const digitosTelefone = telefone.replace(/\D/g, '');
    if (digitosTelefone.length < 10) {
      toast.error('Informe um telefone válido com DDD.');
      return;
    }
    if (senha.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (senha !== confirmarSenha) {
      toast.error('As senhas não conferem.');
      return;
    }

    setSubmitting(true);
    try {
      await authService.cadastrar({
        nome: nome.trim(),
        telefone: digitosTelefone,
        email: email.trim(),
        senha,
      });
      toast.success('Cadastro realizado! Faça login com seu telefone.');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(extractApiErrorMessage(error, 'Não foi possível concluir o cadastro.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="mb-6">
          <p className="text-lg font-bold tracking-tight text-slate-900 mb-4">ServirEscala</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Criar conta</h2>
          <p className="mt-1 text-sm text-slate-600">
            Cadastre-se como voluntário para acompanhar suas escalas.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="nome" className="block text-sm font-medium text-slate-700 mb-1.5">
              Nome completo
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="nome"
                type="text"
                autoComplete="name"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="telefone" className="block text-sm font-medium text-slate-700 mb-1.5">
              Celular (WhatsApp)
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
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1.5">
              E-mail
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.nome@igreja.org"
                className={inputClass}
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
                autoComplete="new-password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="confirmarSenha" className="block text-sm font-medium text-slate-700 mb-1.5">
              Confirmar senha
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="confirmarSenha"
                type="password"
                autoComplete="new-password"
                required
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                placeholder="Repita a senha"
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            <span>{submitting ? 'Cadastrando...' : 'Cadastrar'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Já tem conta?{' '}
          <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-800">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}
