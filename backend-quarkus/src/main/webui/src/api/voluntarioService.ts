import { apiClient } from './client';
import type { VoluntarioRequest, VoluntarioResponse } from '../types';

export interface VoluntarioSugestaoPublica {
  nome: string;
  telefoneMascarado: string | null;
}

export const voluntarioService = {
  async meuPerfil(): Promise<VoluntarioResponse | null> {
    const res = await apiClient.get<VoluntarioResponse>('/api/voluntarios/me', {
      validateStatus: (status) => status === 200 || status === 204,
    });
    return res.status === 200 ? res.data : null;
  },

  async listar(params?: { areaId?: number; apenasAtivos?: boolean }): Promise<VoluntarioResponse[]> {
    const { data } = await apiClient.get<VoluntarioResponse[]>('/api/voluntarios', { params });
    return data;
  },

  async buscarPorId(id: number): Promise<VoluntarioResponse> {
    const { data } = await apiClient.get<VoluntarioResponse>(`/api/voluntarios/${id}`);
    return data;
  },

  async criar(payload: VoluntarioRequest): Promise<VoluntarioResponse> {
    const { data } = await apiClient.post<VoluntarioResponse>('/api/voluntarios', payload);
    return data;
  },

  async atualizar(id: number, payload: VoluntarioRequest): Promise<VoluntarioResponse> {
    const { data } = await apiClient.put<VoluntarioResponse>(`/api/voluntarios/${id}`, payload);
    return data;
  },

  async desativar(id: number): Promise<void> {
    await apiClient.delete(`/api/voluntarios/${id}`);
  },

  async buscarPublico(nome: string): Promise<VoluntarioSugestaoPublica[]> {
    const { data } = await apiClient.get<VoluntarioSugestaoPublica[]>('/api/voluntarios/publico/busca', {
      params: { nome },
    });
    return data;
  },
};
