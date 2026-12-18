import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode';
import { authService } from '../api/authService';
import { registerUnauthorizedHandler, setAuthToken } from '../api/client';
import type { AuthUser, JwtClaimsPayload, LoginRequest, PerfilUsuario } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (credentials: LoginRequest) => Promise<AuthUser>;
  demoLogin: (perfil: PerfilUsuario) => Promise<AuthUser>;
  logout: () => Promise<void>;
  getHomeRoute: (perfil?: PerfilUsuario) => string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function parseUserFromToken(token: string): AuthUser | null {
  try {
    const decoded = jwtDecode<JwtClaimsPayload>(token);
    if (decoded.exp && decoded.exp * 1000 <= Date.now()) {
      return null;
    }

    const groups = Array.isArray(decoded.groups) ? decoded.groups : [];
    const perfil: PerfilUsuario = groups.includes('ADMIN')
      ? 'ADMIN'
      : groups.includes('LIDER')
        ? 'LIDER'
        : 'VOLUNTARIO';

    const rawVolId = decoded.voluntarioId;
    const voluntarioId =
      rawVolId !== undefined && rawVolId !== null && rawVolId !== '' ? Number(rawVolId) : null;

    return {
      email: decoded.upn,
      perfil,
      voluntarioId: Number.isFinite(voluntarioId) ? voluntarioId : null,
    };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const applyToken = useCallback((jwtToken: string): AuthUser => {
    const parsed = parseUserFromToken(jwtToken);
    if (!parsed) {
      throw new Error('Token JWT inválido ou expirado.');
    }
    setAuthToken(jwtToken);
    setToken(jwtToken);
    setUser(parsed);
    return parsed;
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearSession();
    });
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const restored = await authService.restoreSession();
        if (active && restored?.token) {
          applyToken(restored.token);
        }
      } catch {
        // Sem sessão prévia ativa
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [applyToken]);

  const login = useCallback(
    async (credentials: LoginRequest): Promise<AuthUser> => {
      const response = await authService.login(credentials);
      return applyToken(response.token);
    },
    [applyToken],
  );

  const demoLogin = useCallback(
    async (perfil: PerfilUsuario): Promise<AuthUser> => {
      const response = await authService.demoLogin(perfil);
      return applyToken(response.token);
    },
    [applyToken],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignora falha de rede ao encerrar sessão local
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const getHomeRoute = useCallback(
    (perfil?: PerfilUsuario) => {
      const target = perfil ?? user?.perfil;
      if (target === 'ADMIN' || target === 'LIDER') {
        return '/eventos';
      }
      return '/cultos-disponiveis';
    },
    [user?.perfil],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      loading,
      login,
      demoLogin,
      logout,
      getHomeRoute,
    }),
    [user, token, loading, login, demoLogin, logout, getHomeRoute],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
