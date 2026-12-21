import axios, { AxiosError } from 'axios';
import { toast } from 'sonner';
import type { ErroApiResponse } from '../types';

const envApiUrl = import.meta.env.VITE_API_URL as string | undefined;
const baseURL = envApiUrl && envApiUrl.trim().length > 0 ? envApiUrl.trim() : '';

let memoryToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function registerUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

export function extractApiErrorMessage(error: unknown, fallback = 'Não foi possível concluir a operação.'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Partial<ErroApiResponse> | string | undefined;
    if (data && typeof data === 'object' && typeof data.mensagem === 'string' && data.mensagem.trim()) {
      return data.mensagem;
    }
    if (typeof data === 'string' && data.trim()) {
      return data;
    }
    if (error.message === 'Network Error') {
      return 'Sem conexão com o servidor. Verifique se a API está ativa.';
    }
  }
  return fallback;
}

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (memoryToken) {
    config.headers.Authorization = `Bearer ${memoryToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ErroApiResponse>) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url ?? '';
    const isAuthEndpoint =
      requestUrl.includes('/api/auth/login') ||
      requestUrl.includes('/api/auth/session') ||
      requestUrl.includes('/api/auth/demo-login');

    if (status === 401 && !isAuthEndpoint) {
      memoryToken = null;
      toast.error('Sua sessão expirou. Faça login novamente.');
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    } else if (!isAuthEndpoint) {
      const mensagem = extractApiErrorMessage(error);
      toast.error(mensagem);
    }

    return Promise.reject(error);
  },
);
