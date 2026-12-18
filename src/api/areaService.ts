import { apiClient } from './client';
import type { AreaRequest, AreaResponse } from '../types';

export const areaService = {
  async listar(apenasAtivas?: boolean): Promise<AreaResponse[]> {
    const { data } = await apiClient.get<AreaResponse[]>('/api/areas', {
      params: apenasAtivas ? { apenasAtivas: true } : undefined,
    });
    return data;
  },

  async buscarPorId(id: number): Promise<AreaResponse> {
    const { data } = await apiClient.get<AreaResponse>(`/api/areas/${id}`);
    return data;
  },

  async criar(payload: AreaRequest): Promise<AreaResponse> {
    const { data } = await apiClient.post<AreaResponse>('/api/areas', payload);
    return data;
  },

  async atualizar(id: number, payload: AreaRequest): Promise<AreaResponse> {
    const { data } = await apiClient.put<AreaResponse>(`/api/areas/${id}`, payload);
    return data;
  },

  async desativar(id: number): Promise<void> {
    await apiClient.delete(`/api/areas/${id}`);
  },
};
