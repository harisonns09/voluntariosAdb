import { apiClient } from './client';
import type {
  CadastroRequest,
  LoginRequest,
  LoginResponse,
  PerfilUsuario,
  RegistrarUsuarioRequest,
  UsuarioResponse,
} from '../types';

export const authService = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/api/auth/login', payload);
    return data;
  },

  async cadastrar(payload: CadastroRequest): Promise<UsuarioResponse> {
    const { data } = await apiClient.post<UsuarioResponse>('/api/auth/cadastro', payload);
    return data;
  },

  async demoLogin(perfil: PerfilUsuario): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/api/auth/demo-login', { perfil });
    return data;
  },

  async restoreSession(): Promise<LoginResponse | null> {
    const res = await apiClient.get<LoginResponse>('/api/auth/session', {
      validateStatus: (status) => status === 200 || status === 204,
    });
    return res.status === 200 ? res.data : null;
  },

  async logout(): Promise<void> {
    await apiClient.post('/api/auth/logout');
  },

  async registrar(payload: RegistrarUsuarioRequest): Promise<UsuarioResponse> {
    const { data } = await apiClient.post<UsuarioResponse>('/api/auth/registrar', payload);
    return data;
  },

  async listarUsuarios(): Promise<UsuarioResponse[]> {
    const { data } = await apiClient.get<UsuarioResponse[]>('/api/auth/usuarios');
    return data;
  },

  async atualizarStatusUsuario(id: number, ativo: boolean): Promise<UsuarioResponse> {
    const { data } = await apiClient.patch<UsuarioResponse>(`/api/auth/usuarios/${id}/status`, { ativo });
    return data;
  },
};
