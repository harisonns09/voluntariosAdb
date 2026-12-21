export type PerfilUsuario = 'ADMIN' | 'LIDER' | 'VOLUNTARIO';

export type StatusEscala = 'PENDENTE' | 'CONFIRMADO' | 'RECUSADO' | 'SUBSTITUIDO';

export interface ErroApiResponse {
  status: number;
  erro: string;
  mensagem: string;
  timestamp: string;
}

export interface JwtClaimsPayload {
  sub?: string;
  iss?: string;
  upn: string;
  groups: PerfilUsuario[] | string[];
  voluntarioId?: number | string;
  exp?: number;
}

export interface AuthUser {
  email: string;
  perfil: PerfilUsuario;
  voluntarioId: number | null;
}

export interface LoginRequest {
  telefone: string;
  senha: string;
}

export interface CadastroRequest {
  nome: string;
  telefone: string;
  email: string;
  senha: string;
}

export interface LoginResponse {
  token: string;
  tipo: string;
  expiresIn: number;
  email: string;
  perfil: PerfilUsuario;
  voluntarioId: number | null;
}

export interface RegistrarUsuarioRequest {
  email: string;
  senha: string;
  perfil: PerfilUsuario;
  voluntarioId: number | null;
}

export interface UsuarioResponse {
  id: number;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  voluntarioId: number | null;
  voluntarioNome: string | null;
}

export interface AreaRequest {
  nome: string;
  descricao: string | null;
  vagasPadraoPorEvento: number;
  ativo: boolean;
}

export interface AreaResponse {
  id: number;
  nome: string;
  descricao: string | null;
  vagasPadraoPorEvento: number;
  ativo: boolean;
}

export interface AreaResumoResponse {
  id: number;
  nome: string;
}

export interface VoluntarioRequest {
  nome: string;
  telefone: string;
  email: string;
  ativo: boolean;
}

export interface VoluntarioResponse {
  id: number;
  nome: string;
  telefone: string;
  email: string;
  ativo: boolean;
}

export interface EventoRequest {
  titulo: string;
  dataHoraInicio: string;
  dataHoraFim: string;
  observacoes: string | null;
}

export interface EventoResponse {
  id: number;
  titulo: string;
  dataHoraInicio: string;
  dataHoraFim: string;
  observacoes: string | null;
  visivel: boolean;
}

export interface IndisponibilidadeRequest {
  voluntarioId?: number | null;
  dataInicio: string;
  dataFim: string;
  motivo: string;
}

export interface IndisponibilidadeResponse {
  id: number;
  voluntarioId: number;
  voluntarioNome: string;
  dataInicio: string;
  dataFim: string;
  motivo: string;
}

export interface EscalaCreateRequest {
  eventoId: number;
  areaId: number;
  voluntarioId: number;
}

export interface AutoEscalarRequest {
  eventoId: number;
  areaId: number;
}

export interface EscalaPublicaRequest {
  nome: string;
  telefone: string;
  eventoId: number;
  areaId: number;
}

export interface EscalaSubstituirRequest {
  novoVoluntarioId: number;
}

export interface EscalaResponse {
  id: number;
  eventoId: number;
  eventoTitulo: string;
  eventoDataHoraInicio: string;
  eventoDataHoraFim: string;
  areaId: number;
  areaNome: string;
  voluntarioId: number;
  voluntarioNome: string;
  voluntarioTelefone: string;
  status: StatusEscala;
  dataUltimaAtualizacao: string;
}

export interface SugestaoEscalaResponse {
  eventoId: number;
  eventoTitulo: string;
  totalAlocacoesCriadas: number;
  alocacoes: EscalaResponse[];
}
