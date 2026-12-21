import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  HandHeart,
  Layers,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { PerfilUsuario } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: typeof CalendarDays;
  roles: PerfilUsuario[];
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/cultos-disponiveis',
    label: 'Cultos Disponíveis',
    icon: HandHeart,
    roles: ['ADMIN', 'LIDER', 'VOLUNTARIO'],
  },
  {
    to: '/minhas-escalas',
    label: 'Minhas Escalas',
    icon: CalendarCheck,
    roles: ['ADMIN', 'LIDER', 'VOLUNTARIO'],
  },
  {
    to: '/indisponibilidades',
    label: 'Indisponibilidades',
    icon: CalendarOff,
    roles: ['ADMIN', 'LIDER', 'VOLUNTARIO'],
  },
  {
    to: '/eventos',
    label: 'Eventos e Escalas',
    icon: CalendarDays,
    roles: ['ADMIN', 'LIDER'],
  },
  {
    to: '/voluntarios',
    label: 'Voluntários',
    icon: Users,
    roles: ['ADMIN', 'LIDER'],
  },
  {
    to: '/areas',
    label: 'Áreas / Ministérios',
    icon: Layers,
    roles: ['ADMIN', 'LIDER'],
  },
  {
    to: '/usuarios',
    label: 'Usuários',
    icon: ShieldCheck,
    roles: ['ADMIN'],
  },
];

const ROLE_LABELS: Record<PerfilUsuario, string> = {
  ADMIN: 'Administrador',
  LIDER: 'Líder de Ministério',
  VOLUNTARIO: 'Voluntário',
};

interface LayoutProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function Layout({ title, subtitle, action, children }: LayoutProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNav = NAV_ITEMS.filter((item) => user && item.roles.includes(user.perfil));

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(`${path}/`);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="flex items-center justify-between h-16 px-6 border-b border-slate-200">
        <Link
          to={user?.perfil === 'ADMIN' || user?.perfil === 'LIDER' ? '/eventos' : '/cultos-disponiveis'}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
          onClick={() => setMobileOpen(false)}
        >
          ServirEscala
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Fechar menu"
          className="lg:hidden p-2 -mr-2 text-slate-500 hover:text-slate-900 rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navegação principal">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                active
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {user ? (
        <div className="p-4 border-t border-slate-200">
          <div className="mb-3 px-2">
            <p className="text-sm font-medium text-slate-900 truncate">{user.email}</p>
            <p className="text-xs text-slate-500 mt-0.5">{ROLE_LABELS[user.perfil]}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair da conta</span>
          </button>
        </div>
      ) : (
        <div className="p-4 border-t border-slate-200">
          <Link
            to="/login"
            onClick={() => setMobileOpen(false)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            <span>Entrar (líderes)</span>
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] h-full z-10">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Header (56px <= 15% mobile sticky cap) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-white border-b border-slate-200 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Abrir menu de navegação"
            className="p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-base font-bold tracking-tight text-slate-900 truncate">
            ServirEscala
          </span>
          <div className="w-9" aria-hidden="true" />
        </header>

        {/* Page Header + Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
                  {title}
                </h1>
                {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
              </div>
              {action && <div className="flex items-center gap-2.5 shrink-0">{action}</div>}
            </div>

            <div className="mt-6">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
}
