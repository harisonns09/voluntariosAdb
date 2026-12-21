import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { AcessoNegadoPage } from './pages/AcessoNegadoPage';
import { AreasPage } from './pages/AreasPage';
import { CadastroPage } from './pages/CadastroPage';
import { CultosDisponiveisPage } from './pages/CultosDisponiveisPage';
import { EventoEscalaPage } from './pages/EventoEscalaPage';
import { EventosPage } from './pages/EventosPage';
import { IndisponibilidadesPage } from './pages/IndisponibilidadesPage';
import { LoginPage } from './pages/LoginPage';
import { MinhasEscalasPage } from './pages/MinhasEscalasPage';
import { UsuariosPage } from './pages/UsuariosPage';
import { VoluntariosPage } from './pages/VoluntariosPage';

function RootRedirect() {
  const { isAuthenticated, loading, getHomeRoute } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <span className="text-sm text-slate-500">Carregando...</span>
      </div>
    );
  }
  return <Navigate to={isAuthenticated ? getHomeRoute() : '/cultos-disponiveis'} replace />;
}


export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<CadastroPage />} />
          <Route path="/acesso-negado" element={<AcessoNegadoPage />} />

          {/* Página inicial pública: cultos disponíveis */}
          <Route path="/cultos-disponiveis" element={<CultosDisponiveisPage />} />

          {/* Rotas acessíveis por VOLUNTARIO, LIDER e ADMIN */}
          <Route element={<ProtectedRoute allowedRoles={['VOLUNTARIO', 'LIDER', 'ADMIN']} />}>
            <Route path="/minhas-escalas" element={<MinhasEscalasPage />} />
            <Route path="/indisponibilidades" element={<IndisponibilidadesPage />} />
          </Route>

          {/* Rotas acessíveis por ADMIN e LIDER */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'LIDER']} />}>
            <Route path="/eventos" element={<EventosPage />} />
            <Route path="/eventos/:id/escala" element={<EventoEscalaPage />} />
            <Route path="/voluntarios" element={<VoluntariosPage />} />
            <Route path="/areas" element={<AreasPage />} />
          </Route>

          {/* Rotas exclusivas para ADMIN */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/usuarios" element={<UsuariosPage />} />
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
