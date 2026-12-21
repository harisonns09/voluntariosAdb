import { apiClient } from './client';
import type {
  AutoEscalarRequest,
  EscalaCreateRequest,
  EscalaPublicaRequest,
  EscalaResponse,
  EscalaSubstituirRequest,
  SugestaoEscalaResponse,
} from '../types';

export const escalaService = {
  async listarMinhas(): Promise<EscalaResponse[]> {
    const { data } = await apiClient.get<EscalaResponse[]>('/api/escalas/minhas');
    return data;
  },

  async listarPorEvento(eventoId: number): Promise<EscalaResponse[]> {
    const { data } = await apiClient.get<EscalaResponse[]>(`/api/escalas/evento/${eventoId}`);
    return data;
  },

  async criar(payload: EscalaCreateRequest): Promise<EscalaResponse> {
    const { data } = await apiClient.post<EscalaResponse>('/api/escalas', payload);
    return data;
  },

  async autoEscalar(payload: AutoEscalarRequest): Promise<EscalaResponse> {
    const { data } = await apiClient.post<EscalaResponse>('/api/escalas/auto-escalar', payload);
    return data;
  },

  async escalarPublico(payload: EscalaPublicaRequest): Promise<EscalaResponse> {
    const { data } = await apiClient.post<EscalaResponse>('/api/escalas/publica', payload);
    return data;
  },

  async gerarSugestao(eventoId: number): Promise<SugestaoEscalaResponse> {
    const { data } = await apiClient.post<SugestaoEscalaResponse>(`/api/escalas/evento/${eventoId}/sugerir`);
    return data;
  },

  async confirmar(id: number): Promise<EscalaResponse> {
    const { data } = await apiClient.patch<EscalaResponse>(`/api/escalas/${id}/confirmar`);
    return data;
  },

  async recusar(id: number): Promise<EscalaResponse> {
    const { data } = await apiClient.patch<EscalaResponse>(`/api/escalas/${id}/recusar`);
    return data;
  },

  async substituir(id: number, payload: EscalaSubstituirRequest): Promise<EscalaResponse> {
    const { data } = await apiClient.patch<EscalaResponse>(`/api/escalas/${id}/substituir`, payload);
    return data;
  },

  async excluir(id: number): Promise<void> {
    await apiClient.delete(`/api/escalas/${id}`);
  },

  async obterTextoWhatsApp(eventoId: number): Promise<string> {
    const { data } = await apiClient.get<string>(`/api/escalas/evento/${eventoId}/texto-whatsapp`, {
      responseType: 'text',
      headers: { Accept: 'text/plain' },
    });
    return data;
  },
};
