import { apiClient } from './client';
import type {
  CadastroRequest,
  LoginRequest,
  LoginResponse,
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
