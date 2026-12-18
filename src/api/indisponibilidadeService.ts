import { apiClient } from './client';
import type { IndisponibilidadeRequest, IndisponibilidadeResponse } from '../types';

export const indisponibilidadeService = {
  async listar(voluntarioId?: number): Promise<IndisponibilidadeResponse[]> {
    const { data } = await apiClient.get<IndisponibilidadeResponse[]>('/api/indisponibilidades', {
      params: voluntarioId ? { voluntarioId } : undefined,
    });
    return data;
  },

  async criar(payload: IndisponibilidadeRequest): Promise<IndisponibilidadeResponse> {
    const { data } = await apiClient.post<IndisponibilidadeResponse>('/api/indisponibilidades', payload);
    return data;
  },

  async excluir(id: number): Promise<void> {
    await apiClient.delete(`/api/indisponibilidades/${id}`);
  },
};
