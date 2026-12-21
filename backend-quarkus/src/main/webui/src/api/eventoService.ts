import { apiClient } from './client';
import type { EventoRequest, EventoResponse } from '../types';

export const eventoService = {
  async listar(): Promise<EventoResponse[]> {
    const { data } = await apiClient.get<EventoResponse[]>('/api/eventos');
    return data;
  },

  async buscarPorId(id: number): Promise<EventoResponse> {
    const { data } = await apiClient.get<EventoResponse>(`/api/eventos/${id}`);
    return data;
  },

  async criar(payload: EventoRequest): Promise<EventoResponse> {
    const { data } = await apiClient.post<EventoResponse>('/api/eventos', payload);
    return data;
  },

  async atualizar(id: number, payload: EventoRequest): Promise<EventoResponse> {
    const { data } = await apiClient.put<EventoResponse>(`/api/eventos/${id}`, payload);
    return data;
  },

  async excluir(id: number): Promise<void> {
    await apiClient.delete(`/api/eventos/${id}`);
  },

  async alterarVisibilidade(id: number, visivel: boolean): Promise<EventoResponse> {
    const { data } = await apiClient.patch<EventoResponse>(`/api/eventos/${id}/visibilidade`, { visivel });
    return data;
  },
};
