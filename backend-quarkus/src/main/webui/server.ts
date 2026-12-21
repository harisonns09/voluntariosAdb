import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type NextFunction, type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';

type PerfilUsuario = 'ADMIN' | 'LIDER' | 'VOLUNTARIO';
type StatusEscala = 'PENDENTE' | 'CONFIRMADO' | 'RECUSADO' | 'SUBSTITUIDO';

interface AreaRecord {
  id: number;
  nome: string;
  descricao: string | null;
  vagasPadraoPorEvento: number;
  ativo: boolean;
}

interface VoluntarioRecord {
  id: number;
  nome: string;
  telefone: string;
  email: string;
  ativo: boolean;
  areasIds: number[];
}

interface UsuarioRecord {
  id: number;
  email: string;
  senhaHash: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  voluntarioId: number | null;
}

interface EventoRecord {
  id: number;
  titulo: string;
  dataHoraInicio: string;
  dataHoraFim: string;
  observacoes: string | null;
}

interface IndisponibilidadeRecord {
  id: number;
  voluntarioId: number;
  dataInicio: string;
  dataFim: string;
  motivo: string;
}

interface EscalaRecord {
  id: number;
  eventoId: number;
  areaId: number;
  voluntarioId: number;
  status: StatusEscala;
  dataUltimaAtualizacao: string;
}

interface DatabaseState {
  seq: {
    areas: number;
    voluntarios: number;
    usuarios: number;
    eventos: number;
    indisponibilidades: number;
    escalas: number;
  };
  areas: AreaRecord[];
  voluntarios: VoluntarioRecord[];
  usuarios: UsuarioRecord[];
  eventos: EventoRecord[];
  indisponibilidades: IndisponibilidadeRecord[];
  escalas: EscalaRecord[];
}

interface AuthPayload {
  sub: string;
  iss: string;
  upn: string;
  groups: PerfilUsuario[];
  voluntarioId?: number;
}

interface AuthenticatedRequest extends Request {
  auth?: AuthPayload;
}

const PORT = Number(process.env.PORT || 3000);
const JWT_ISSUER = process.env.JWT_ISSUER || 'https://escala.igreja.org';
const JWT_DURATION_SECONDS = Number(process.env.JWT_DURATION_SECONDS || 28800);
const JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
    ? process.env.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');
const SESSION_COOKIE_NAME = 'servirescala_session';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'escala-igreja-db.json');

function toLocalIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function nextSundayOffset(daysAhead: number, hours: number, minutes: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hours, minutes, 0, 0);
  return toLocalIso(d);
}

function createInitialSeed(): DatabaseState {
  const nowIso = toLocalIso(new Date());
  const pastStart = nextSundayOffset(-7, 9, 0);
  const pastEnd = nextSundayOffset(-7, 11, 30);

  return {
    seq: {
      areas: 4,
      voluntarios: 8,
      usuarios: 3,
      eventos: 4,
      indisponibilidades: 1,
      escalas: 6,
    },
    areas: [
      {
        id: 1,
        nome: 'Estacionamento',
        descricao: 'Recepção de veículos e organização do pátio principal',
        vagasPadraoPorEvento: 3,
        ativo: true,
      },
      {
        id: 2,
        nome: 'Porta da Frente',
        descricao: 'Boas-vindas, entrega de boletins e acolhimento na entrada principal',
        vagasPadraoPorEvento: 2,
        ativo: true,
      },
      {
        id: 3,
        nome: 'Estacionamento de Baixo',
        descricao: 'Orientação de vagas e fluxo no anexo inferior',
        vagasPadraoPorEvento: 2,
        ativo: true,
      },
      {
        id: 4,
        nome: 'Kids',
        descricao: 'Cuidado, recepção e ensino infantil durante os cultos',
        vagasPadraoPorEvento: 3,
        ativo: true,
      },
    ],
    voluntarios: [
      { id: 1, nome: 'João Silva', telefone: '5511998112201', email: 'joao@igreja.org', ativo: true, areasIds: [1, 3] },
      { id: 2, nome: 'Carlos Eduardo', telefone: '5511998112202', email: 'lider@igreja.org', ativo: true, areasIds: [1, 2] },
      { id: 3, nome: 'Mariana Costa', telefone: '5511998112203', email: 'mariana@igreja.org', ativo: true, areasIds: [2, 4] },
      { id: 4, nome: 'Rafael Mendes', telefone: '5511998112204', email: 'rafael@igreja.org', ativo: true, areasIds: [1, 3] },
      { id: 5, nome: 'Beatriz Santos', telefone: '5511998112205', email: 'beatriz@igreja.org', ativo: true, areasIds: [4] },
      { id: 6, nome: 'Lucas Ferreira', telefone: '5511998112206', email: 'lucas@igreja.org', ativo: true, areasIds: [1, 2, 3] },
      { id: 7, nome: 'Fernanda Lima', telefone: '5511998112207', email: 'fernanda@igreja.org', ativo: true, areasIds: [2, 4] },
      { id: 8, nome: 'Gabriel Rocha', telefone: '5511998112208', email: 'gabriel@igreja.org', ativo: true, areasIds: [1, 3] },
    ],
    // Hashes BCrypt correspondentes a V2__seed_data.sql
    usuarios: [
      {
        id: 1,
        email: 'admin@igreja.org',
        senhaHash: '$2a$10$DntUCEPKih7fEUhGiNjvhe.MjOkY/cmaW74LdVlyOq5QFs/FPW9Sy',
        perfil: 'ADMIN',
        ativo: true,
        voluntarioId: null,
      },
      {
        id: 2,
        email: 'lider@igreja.org',
        senhaHash: '$2a$10$sh0d5JVqlosHIk1Iyb85l.pAAdqIqlCT7O47GxyibcvN0py7TAYm.',
        perfil: 'LIDER',
        ativo: true,
        voluntarioId: 2,
      },
      {
        id: 3,
        email: 'joao@igreja.org',
        senhaHash: '$2a$10$/0KaIDa0NcXjnb.y60petOfiOYR439YRsXfNNBHENN8RvphUSOeyW',
        perfil: 'VOLUNTARIO',
        ativo: true,
        voluntarioId: 1,
      },
    ],
    eventos: [
      {
        id: 1,
        titulo: 'Culto de Domingo - Manhã',
        dataHoraInicio: nextSundayOffset(3, 9, 0),
        dataHoraFim: nextSundayOffset(3, 11, 30),
        observacoes: 'Chegar com 30 minutos de antecedência para oração da equipe.',
      },
      {
        id: 2,
        titulo: 'Culto de Domingo - Noite',
        dataHoraInicio: nextSundayOffset(3, 18, 30),
        dataHoraFim: nextSundayOffset(3, 21, 0),
        observacoes: 'Uniforme padrão do ministério. Briefing às 18h00.',
      },
      {
        id: 3,
        titulo: 'Culto de Quarta - Oração e Palavra',
        dataHoraInicio: nextSundayOffset(6, 19, 30),
        dataHoraFim: nextSundayOffset(6, 21, 30),
        observacoes: 'Abertura dos portões às 19h00.',
      },
      {
        id: 4,
        titulo: 'Culto de Domingo Anterior - Manhã',
        dataHoraInicio: pastStart,
        dataHoraFim: pastEnd,
        observacoes: 'Histórico para cálculo do rodízio justo.',
      },
    ],
    indisponibilidades: [
      {
        id: 1,
        voluntarioId: 8,
        dataInicio: nextSundayOffset(2, 0, 0),
        dataFim: nextSundayOffset(4, 23, 59),
        motivo: 'Viagem a trabalho',
      },
    ],
    escalas: [
      { id: 1, eventoId: 1, areaId: 1, voluntarioId: 1, status: 'PENDENTE', dataUltimaAtualizacao: nowIso },
      { id: 2, eventoId: 1, areaId: 1, voluntarioId: 4, status: 'CONFIRMADO', dataUltimaAtualizacao: nowIso },
      { id: 3, eventoId: 1, areaId: 2, voluntarioId: 2, status: 'CONFIRMADO', dataUltimaAtualizacao: nowIso },
      { id: 4, eventoId: 1, areaId: 4, voluntarioId: 3, status: 'PENDENTE', dataUltimaAtualizacao: nowIso },
      { id: 5, eventoId: 2, areaId: 3, voluntarioId: 1, status: 'CONFIRMADO', dataUltimaAtualizacao: nowIso },
      { id: 6, eventoId: 4, areaId: 1, voluntarioId: 6, status: 'CONFIRMADO', dataUltimaAtualizacao: pastStart },
    ],
  };
}

function loadDatabase(): DatabaseState {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(raw) as DatabaseState;
    }
  } catch {
    // Recria base inicial caso arquivo esteja corrompido
  }
  const initial = createInitialSeed();
  saveDatabase(initial);
  return initial;
}

function saveDatabase(db: DatabaseState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

const db: DatabaseState = loadDatabase();

function sendError(res: Response, status: number, erro: string, mensagem: string) {
  return res.status(status).json({
    status,
    erro,
    mensagem,
    timestamp: toLocalIso(new Date()),
  });
}

function signToken(usuario: UsuarioRecord): string {
  const payload: Record<string, unknown> = {
    upn: usuario.email,
    groups: [usuario.perfil],
  };
  if (usuario.voluntarioId !== null) {
    payload.voluntarioId = usuario.voluntarioId;
  }
  return jwt.sign(payload, JWT_SECRET, {
    subject: String(usuario.id),
    issuer: JWT_ISSUER,
    expiresIn: JWT_DURATION_SECONDS,
  });
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function setSessionCookie(res: Response, token: string) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${JWT_DURATION_SECONDS}`,
    'SameSite=None',
    'Secure',
    'Partitioned',
  ];
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(res: Response) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Max-Age=0; SameSite=None; Secure; Partitioned`,
  );
}

function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token: string | null = null;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }
  if (!token) {
    return sendError(res, 401, 'Não Autorizado', 'Autenticação obrigatória ou token ausente.');
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET, { issuer: JWT_ISSUER }) as AuthPayload;
    const usuario = db.usuarios.find((u) => String(u.id) === String(decoded.sub));
    if (!usuario || !usuario.ativo) {
      return sendError(res, 401, 'Não Autorizado', 'Sessão inválida ou usuário inativo.');
    }
    req.auth = {
      sub: decoded.sub,
      iss: decoded.iss,
      upn: decoded.upn,
      groups: decoded.groups,
      voluntarioId: decoded.voluntarioId,
    };
    return next();
  } catch {
    return sendError(res, 401, 'Não Autorizado', 'Token expirado ou inválido.');
  }
}

function requireRoles(...allowed: PerfilUsuario[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const groups = req.auth?.groups ?? [];
    if (!allowed.some((role) => groups.includes(role))) {
      return sendError(res, 403, 'Acesso Negado', 'Você não possui permissão para executar esta operação.');
    }
    return next();
  };
}

function isGestor(auth?: AuthPayload): boolean {
  const groups = auth?.groups ?? [];
  return groups.includes('ADMIN') || groups.includes('LIDER');
}

function parseId(raw: string | string[]): number | null {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(val);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function periodsOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  const a1 = new Date(startA).getTime();
  const a2 = new Date(endA).getTime();
  const b1 = new Date(startB).getTime();
  const b2 = new Date(endB).getTime();
  return a1 < b2 && a2 > b1;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function mapVoluntarioResponse(v: VoluntarioRecord) {
  const areasAptas = v.areasIds
    .map((id) => db.areas.find((a) => a.id === id))
    .filter((a): a is AreaRecord => Boolean(a))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((a) => ({ id: a.id, nome: a.nome }));

  return {
    id: v.id,
    nome: v.nome,
    telefone: v.telefone,
    email: v.email,
    ativo: v.ativo,
    areasAptas,
  };
}

function mapUsuarioResponse(u: UsuarioRecord) {
  const vol = u.voluntarioId ? db.voluntarios.find((v) => v.id === u.voluntarioId) : null;
  return {
    id: u.id,
    email: u.email,
    perfil: u.perfil,
    ativo: u.ativo,
    voluntarioId: u.voluntarioId,
    voluntarioNome: vol ? vol.nome : null,
  };
}

function mapEscalaResponse(e: EscalaRecord) {
  const evento = db.eventos.find((ev) => ev.id === e.eventoId)!;
  const area = db.areas.find((a) => a.id === e.areaId)!;
  const vol = db.voluntarios.find((v) => v.id === e.voluntarioId)!;
  return {
    id: e.id,
    eventoId: evento.id,
    eventoTitulo: evento.titulo,
    eventoDataHoraInicio: evento.dataHoraInicio,
    eventoDataHoraFim: evento.dataHoraFim,
    areaId: area.id,
    areaNome: area.nome,
    voluntarioId: vol.id,
    voluntarioNome: vol.nome,
    voluntarioTelefone: vol.telefone,
    status: e.status,
    dataUltimaAtualizacao: e.dataUltimaAtualizacao,
  };
}

function mapIndisponibilidadeResponse(ind: IndisponibilidadeRecord) {
  const vol = db.voluntarios.find((v) => v.id === ind.voluntarioId);
  return {
    id: ind.id,
    voluntarioId: ind.voluntarioId,
    voluntarioNome: vol ? vol.nome : 'Voluntário',
    dataInicio: ind.dataInicio,
    dataFim: ind.dataFim,
    motivo: ind.motivo,
  };
}

function existeConflitoHorario(voluntarioId: number, inicio: string, fim: string, ignorarEscalaId?: number): boolean {
  return db.escalas.some((e) => {
    if (e.voluntarioId !== voluntarioId) return false;
    if (e.status !== 'PENDENTE' && e.status !== 'CONFIRMADO') return false;
    if (ignorarEscalaId && e.id === ignorarEscalaId) return false;
    const ev = db.eventos.find((item) => item.id === e.eventoId);
    if (!ev) return false;
    return periodsOverlap(ev.dataHoraInicio, ev.dataHoraFim, inicio, fim);
  });
}

function existeIndisponibilidade(voluntarioId: number, inicio: string, fim: string): boolean {
  return db.indisponibilidades.some(
    (ind) => ind.voluntarioId === voluntarioId && periodsOverlap(ind.dataInicio, ind.dataFim, inicio, fim),
  );
}

function validarAlocacao(
  evento: EventoRecord,
  area: AreaRecord,
  voluntario: VoluntarioRecord,
  ignorarEscalaId?: number,
): string | null {
  if (!area.ativo) {
    return 'A área selecionada está inativa e não aceita novas alocações.';
  }
  if (!voluntario.ativo) {
    return 'O voluntário selecionado está inativo.';
  }
  if (!voluntario.areasIds.includes(area.id)) {
    return `O voluntário ${voluntario.nome} não possui aptidão vinculada para a área ${area.nome}.`;
  }
  if (existeConflitoHorario(voluntario.id, evento.dataHoraInicio, evento.dataHoraFim, ignorarEscalaId)) {
    return `Conflito de horário: ${voluntario.nome} já está escalado em outra área ou evento no mesmo período.`;
  }
  if (existeIndisponibilidade(voluntario.id, evento.dataHoraInicio, evento.dataHoraFim)) {
    return `Voluntário indisponível nesta data: ${voluntario.nome} informou indisponibilidade para este período.`;
  }
  return null;
}

function formatDatePtBr(iso: string): string {
  const date = new Date(iso);
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function formatTimePtBr(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // =========================================================================
  // AUTH & USUÁRIOS (/api/auth)
  // =========================================================================
  app.post('/api/auth/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const senha = typeof req.body?.senha === 'string' ? req.body.senha : '';

    if (!email || !isValidEmail(email) || !senha) {
      return sendError(res, 400, 'Erro de Validação', 'Informe um e-mail válido e senha.');
    }

    const usuario = db.usuarios.find((u) => u.email.toLowerCase() === email);
    if (!usuario || !bcrypt.compareSync(senha, usuario.senhaHash)) {
      return sendError(res, 400, 'Regra de Negócio', 'E-mail ou senha inválidos.');
    }
    if (!usuario.ativo) {
      return sendError(res, 400, 'Regra de Negócio', 'Esta conta de usuário está inativa. Contate o administrador.');
    }

    const token = signToken(usuario);
    setSessionCookie(res, token);

    return res.json({
      token,
      tipo: 'Bearer',
      expiresIn: JWT_DURATION_SECONDS,
      email: usuario.email,
      perfil: usuario.perfil,
      voluntarioId: usuario.voluntarioId,
    });
  });

  // Endpoint auxiliar de acesso rápido para demonstração em preview (desativável via ALLOW_DEMO_LOGIN=false)
  app.post('/api/auth/demo-login', (req, res) => {
    if (process.env.NODE_ENV === 'production' || process.env.ALLOW_DEMO_LOGIN === 'false') {
      return sendError(res, 403, 'Acesso Negado', 'Acesso de demonstração desativado neste ambiente.');
    }
    const perfil = req.body?.perfil as PerfilUsuario;
    if (!['ADMIN', 'LIDER', 'VOLUNTARIO'].includes(perfil)) {
      return sendError(res, 400, 'Erro de Validação', 'Perfil de demonstração inválido.');
    }
    const usuario = db.usuarios.find((u) => u.perfil === perfil && u.ativo);
    if (!usuario) {
      return sendError(res, 404, 'Recurso Não Encontrado', 'Conta de demonstração indisponível.');
    }

    const token = signToken(usuario);
    setSessionCookie(res, token);

    return res.json({
      token,
      tipo: 'Bearer',
      expiresIn: JWT_DURATION_SECONDS,
      email: usuario.email,
      perfil: usuario.perfil,
      voluntarioId: usuario.voluntarioId,
    });
  });

  app.get('/api/auth/session', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE_NAME];
    if (!token) {
      return res.status(204).send();
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET, { issuer: JWT_ISSUER }) as AuthPayload;
      const usuario = db.usuarios.find((u) => String(u.id) === String(decoded.sub));
      if (!usuario || !usuario.ativo) {
        clearSessionCookie(res);
        return res.status(204).send();
      }
      return res.json({
        token,
        tipo: 'Bearer',
        expiresIn: JWT_DURATION_SECONDS,
        email: usuario.email,
        perfil: usuario.perfil,
        voluntarioId: usuario.voluntarioId,
      });
    } catch {
      clearSessionCookie(res);
      return res.status(204).send();
    }
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    return res.status(204).send();
  });

  app.post('/api/auth/registrar', authenticate, requireRoles('ADMIN'), (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const senha = typeof req.body?.senha === 'string' ? req.body.senha : '';
    const perfil = req.body?.perfil as PerfilUsuario;
    const voluntarioId =
      req.body?.voluntarioId === null || req.body?.voluntarioId === undefined || req.body?.voluntarioId === ''
        ? null
        : Number(req.body.voluntarioId);

    if (!email || !isValidEmail(email)) {
      return sendError(res, 400, 'Erro de Validação', 'Informe um e-mail válido.');
    }
    if (senha.length < 6 || senha.length > 100) {
      return sendError(res, 400, 'Erro de Validação', 'Senha deve ter entre 6 e 100 caracteres.');
    }
    if (!['ADMIN', 'LIDER', 'VOLUNTARIO'].includes(perfil)) {
      return sendError(res, 400, 'Erro de Validação', 'Perfil inválido.');
    }
    if (db.usuarios.some((u) => u.email.toLowerCase() === email)) {
      return sendError(res, 400, 'Regra de Negócio', 'Já existe um usuário cadastrado com este e-mail.');
    }

    if (voluntarioId !== null) {
      const vol = db.voluntarios.find((v) => v.id === voluntarioId);
      if (!vol) {
        return sendError(res, 404, 'Recurso Não Encontrado', 'Voluntário não encontrado para vínculo.');
      }
      if (db.usuarios.some((u) => u.voluntarioId === voluntarioId)) {
        return sendError(res, 400, 'Regra de Negócio', 'Este voluntário já está vinculado a outra conta de usuário.');
      }
    }

    const novo: UsuarioRecord = {
      id: ++db.seq.usuarios,
      email,
      senhaHash: bcrypt.hashSync(senha, 10),
      perfil,
      ativo: true,
      voluntarioId,
    };
    db.usuarios.push(novo);
    saveDatabase(db);
    return res.status(201).json(mapUsuarioResponse(novo));
  });

  app.get('/api/auth/usuarios', authenticate, requireRoles('ADMIN'), (_req, res) => {
    return res.json(db.usuarios.map(mapUsuarioResponse));
  });

  app.patch('/api/auth/usuarios/:id/status', authenticate, requireRoles('ADMIN'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const usuario = db.usuarios.find((u) => u.id === id);
    if (!usuario) return sendError(res, 404, 'Recurso Não Encontrado', 'Usuário não encontrado.');
    if (typeof req.body?.ativo !== 'boolean') {
      return sendError(res, 400, 'Erro de Validação', 'Campo ativo é obrigatório.');
    }
    usuario.ativo = req.body.ativo;
    saveDatabase(db);
    return res.json(mapUsuarioResponse(usuario));
  });

  // =========================================================================
  // ÁREAS / MINISTÉRIOS (/api/areas)
  // =========================================================================
  app.get('/api/areas', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req, res) => {
    const apenasAtivas = req.query.apenasAtivas === 'true';
    const list = db.areas
      .filter((a) => (!apenasAtivas ? true : a.ativo))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    return res.json(list);
  });

  app.get('/api/areas/:id', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const area = db.areas.find((a) => a.id === id);
    if (!area) return sendError(res, 404, 'Recurso Não Encontrado', 'Área não encontrada.');
    return res.json(area);
  });

  app.post('/api/areas', authenticate, requireRoles('ADMIN'), (req, res) => {
    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';
    const descricao = typeof req.body?.descricao === 'string' ? req.body.descricao.trim() : null;
    const vagasPadraoPorEvento = Number(req.body?.vagasPadraoPorEvento);
    const ativo = typeof req.body?.ativo === 'boolean' ? req.body.ativo : true;

    if (!nome || nome.length > 120) {
      return sendError(res, 400, 'Erro de Validação', 'Nome da área é obrigatório (máx. 120 caracteres).');
    }
    if (!Number.isInteger(vagasPadraoPorEvento) || vagasPadraoPorEvento < 1) {
      return sendError(res, 400, 'Erro de Validação', 'Vagas padrão por evento deve ser no mínimo 1.');
    }
    if (db.areas.some((a) => a.nome.toLowerCase() === nome.toLowerCase())) {
      return sendError(res, 400, 'Regra de Negócio', 'Já existe uma área cadastrada com o nome informado.');
    }

    const nova: AreaRecord = {
      id: ++db.seq.areas,
      nome,
      descricao: descricao || null,
      vagasPadraoPorEvento,
      ativo,
    };
    db.areas.push(nova);
    saveDatabase(db);
    return res.status(201).json(nova);
  });

  app.put('/api/areas/:id', authenticate, requireRoles('ADMIN'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const area = db.areas.find((a) => a.id === id);
    if (!area) return sendError(res, 404, 'Recurso Não Encontrado', 'Área não encontrada.');

    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';
    const descricao = typeof req.body?.descricao === 'string' ? req.body.descricao.trim() : null;
    const vagasPadraoPorEvento = Number(req.body?.vagasPadraoPorEvento);

    if (!nome || nome.length > 120) {
      return sendError(res, 400, 'Erro de Validação', 'Nome da área é obrigatório.');
    }
    if (!Number.isInteger(vagasPadraoPorEvento) || vagasPadraoPorEvento < 1) {
      return sendError(res, 400, 'Erro de Validação', 'Vagas padrão por evento deve ser no mínimo 1.');
    }
    if (db.areas.some((a) => a.id !== id && a.nome.toLowerCase() === nome.toLowerCase())) {
      return sendError(res, 400, 'Regra de Negócio', 'Já existe outra área cadastrada com o nome informado.');
    }

    area.nome = nome;
    area.descricao = descricao || null;
    area.vagasPadraoPorEvento = vagasPadraoPorEvento;
    if (typeof req.body?.ativo === 'boolean') {
      area.ativo = req.body.ativo;
    }
    saveDatabase(db);
    return res.json(area);
  });

  app.delete('/api/areas/:id', authenticate, requireRoles('ADMIN'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const area = db.areas.find((a) => a.id === id);
    if (!area) return sendError(res, 404, 'Recurso Não Encontrado', 'Área não encontrada.');
    area.ativo = false;
    saveDatabase(db);
    return res.status(204).send();
  });

  // =========================================================================
  // VOLUNTÁRIOS (/api/voluntarios)
  // =========================================================================
  app.get('/api/voluntarios', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const areaId = req.query.areaId ? Number(req.query.areaId) : null;
    const apenasAtivos = req.query.apenasAtivos === 'true';

    const list = db.voluntarios
      .filter((v) => (!apenasAtivos ? true : v.ativo))
      .filter((v) => (!areaId ? true : v.areasIds.includes(areaId)))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      .map(mapVoluntarioResponse);
    return res.json(list);
  });

  app.get('/api/voluntarios/me', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req: AuthenticatedRequest, res) => {
    const volId = req.auth?.voluntarioId;
    if (!volId) {
      return res.status(204).send();
    }
    const vol = db.voluntarios.find((v) => v.id === volId);
    if (!vol) {
      return sendError(res, 404, 'Recurso Não Encontrado', 'Voluntário não encontrado.');
    }
    return res.json(mapVoluntarioResponse(vol));
  });

  app.get('/api/voluntarios/:id', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const vol = db.voluntarios.find((v) => v.id === id);
    if (!vol) return sendError(res, 404, 'Recurso Não Encontrado', 'Voluntário não encontrado.');
    return res.json(mapVoluntarioResponse(vol));
  });

  app.post('/api/voluntarios', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';
    const telefone = typeof req.body?.telefone === 'string' ? req.body.telefone.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const ativo = typeof req.body?.ativo === 'boolean' ? req.body.ativo : true;
    const areasIds: number[] = Array.isArray(req.body?.areasIds)
      ? Array.from(new Set(req.body.areasIds.map(Number).filter((n: number) => Number.isInteger(n) && n > 0)))
      : [];

    if (!nome) return sendError(res, 400, 'Erro de Validação', 'Nome do voluntário é obrigatório.');
    if (!telefone) return sendError(res, 400, 'Erro de Validação', 'Telefone (WhatsApp) é obrigatório.');
    if (!email || !isValidEmail(email)) return sendError(res, 400, 'Erro de Validação', 'E-mail inválido.');
    if (db.voluntarios.some((v) => v.email.toLowerCase() === email)) {
      return sendError(res, 400, 'Regra de Negócio', 'Já existe um voluntário cadastrado com este e-mail.');
    }

    for (const areaId of areasIds) {
      if (!db.areas.some((a) => a.id === areaId)) {
        return sendError(res, 404, 'Recurso Não Encontrado', `Área não encontrada para ID: ${areaId}`);
      }
    }

    const novo: VoluntarioRecord = {
      id: ++db.seq.voluntarios,
      nome,
      telefone,
      email,
      ativo,
      areasIds,
    };
    db.voluntarios.push(novo);
    saveDatabase(db);
    return res.status(201).json(mapVoluntarioResponse(novo));
  });

  app.put('/api/voluntarios/:id', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const vol = db.voluntarios.find((v) => v.id === id);
    if (!vol) return sendError(res, 404, 'Recurso Não Encontrado', 'Voluntário não encontrado.');

    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';
    const telefone = typeof req.body?.telefone === 'string' ? req.body.telefone.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!nome) return sendError(res, 400, 'Erro de Validação', 'Nome do voluntário é obrigatório.');
    if (!telefone) return sendError(res, 400, 'Erro de Validação', 'Telefone (WhatsApp) é obrigatório.');
    if (!email || !isValidEmail(email)) return sendError(res, 400, 'Erro de Validação', 'E-mail inválido.');
    if (db.voluntarios.some((v) => v.id !== id && v.email.toLowerCase() === email)) {
      return sendError(res, 400, 'Regra de Negócio', 'Já existe outro voluntário cadastrado com este e-mail.');
    }

    if (Array.isArray(req.body?.areasIds)) {
      const areasIds: number[] = Array.from(
        new Set(req.body.areasIds.map(Number).filter((n: number) => Number.isInteger(n) && n > 0)),
      );
      for (const areaId of areasIds) {
        if (!db.areas.some((a) => a.id === areaId)) {
          return sendError(res, 404, 'Recurso Não Encontrado', `Área não encontrada para ID: ${areaId}`);
        }
      }
      vol.areasIds = areasIds;
    }

    vol.nome = nome;
    vol.telefone = telefone;
    vol.email = email;
    if (typeof req.body?.ativo === 'boolean') {
      vol.ativo = req.body.ativo;
    }
    saveDatabase(db);
    return res.json(mapVoluntarioResponse(vol));
  });

  app.delete('/api/voluntarios/:id', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const vol = db.voluntarios.find((v) => v.id === id);
    if (!vol) return sendError(res, 404, 'Recurso Não Encontrado', 'Voluntário não encontrado.');
    vol.ativo = false;
    saveDatabase(db);
    return res.status(204).send();
  });

  // =========================================================================
  // EVENTOS (/api/eventos)
  // =========================================================================
  app.get('/api/eventos', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (_req, res) => {
    const list = [...db.eventos].sort(
      (a, b) => new Date(a.dataHoraInicio).getTime() - new Date(b.dataHoraInicio).getTime(),
    );
    return res.json(list);
  });

  app.get('/api/eventos/:id', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const ev = db.eventos.find((e) => e.id === id);
    if (!ev) return sendError(res, 404, 'Recurso Não Encontrado', 'Evento não encontrado.');
    return res.json(ev);
  });

  app.post('/api/eventos', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const titulo = typeof req.body?.titulo === 'string' ? req.body.titulo.trim() : '';
    const dataHoraInicio = typeof req.body?.dataHoraInicio === 'string' ? req.body.dataHoraInicio : '';
    const dataHoraFim = typeof req.body?.dataHoraFim === 'string' ? req.body.dataHoraFim : '';
    const observacoes = typeof req.body?.observacoes === 'string' ? req.body.observacoes.trim() : null;

    if (!titulo) return sendError(res, 400, 'Erro de Validação', 'Título do evento é obrigatório.');
    if (!dataHoraInicio || !dataHoraFim || Number.isNaN(Date.parse(dataHoraInicio)) || Number.isNaN(Date.parse(dataHoraFim))) {
      return sendError(res, 400, 'Erro de Validação', 'Datas de início e fim são obrigatórias.');
    }
    if (new Date(dataHoraFim).getTime() <= new Date(dataHoraInicio).getTime()) {
      return sendError(res, 400, 'Regra de Negócio', 'A data/hora de término do evento deve ser posterior ao início.');
    }

    const novo: EventoRecord = {
      id: ++db.seq.eventos,
      titulo,
      dataHoraInicio,
      dataHoraFim,
      observacoes: observacoes || null,
    };
    db.eventos.push(novo);
    saveDatabase(db);
    return res.status(201).json(novo);
  });

  app.put('/api/eventos/:id', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const ev = db.eventos.find((e) => e.id === id);
    if (!ev) return sendError(res, 404, 'Recurso Não Encontrado', 'Evento não encontrado.');

    const titulo = typeof req.body?.titulo === 'string' ? req.body.titulo.trim() : '';
    const dataHoraInicio = typeof req.body?.dataHoraInicio === 'string' ? req.body.dataHoraInicio : '';
    const dataHoraFim = typeof req.body?.dataHoraFim === 'string' ? req.body.dataHoraFim : '';
    const observacoes = typeof req.body?.observacoes === 'string' ? req.body.observacoes.trim() : null;

    if (!titulo) return sendError(res, 400, 'Erro de Validação', 'Título do evento é obrigatório.');
    if (new Date(dataHoraFim).getTime() <= new Date(dataHoraInicio).getTime()) {
      return sendError(res, 400, 'Regra de Negócio', 'A data/hora de término do evento deve ser posterior ao início.');
    }

    ev.titulo = titulo;
    ev.dataHoraInicio = dataHoraInicio;
    ev.dataHoraFim = dataHoraFim;
    ev.observacoes = observacoes || null;
    saveDatabase(db);
    return res.json(ev);
  });

  app.delete('/api/eventos/:id', authenticate, requireRoles('ADMIN'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const idx = db.eventos.findIndex((e) => e.id === id);
    if (idx === -1) return sendError(res, 404, 'Recurso Não Encontrado', 'Evento não encontrado.');
    db.eventos.splice(idx, 1);
    db.escalas = db.escalas.filter((e) => e.eventoId !== id);
    saveDatabase(db);
    return res.status(204).send();
  });

  // =========================================================================
  // INDISPONIBILIDADES (/api/indisponibilidades)
  // =========================================================================
  app.get('/api/indisponibilidades', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req: AuthenticatedRequest, res) => {
    const gestor = isGestor(req.auth);
    const volIdToken = req.auth?.voluntarioId ?? null;
    const filtroVolId = req.query.voluntarioId ? Number(req.query.voluntarioId) : null;

    let list = [...db.indisponibilidades];
    if (!gestor) {
      list = volIdToken ? list.filter((i) => i.voluntarioId === volIdToken) : [];
    } else if (filtroVolId) {
      list = list.filter((i) => i.voluntarioId === filtroVolId);
    } else if (!req.auth?.groups.includes('ADMIN') && volIdToken) {
      list = list.filter((i) => i.voluntarioId === volIdToken);
    }

    list.sort((a, b) => new Date(b.dataInicio).getTime() - new Date(a.dataInicio).getTime());
    return res.json(list.map(mapIndisponibilidadeResponse));
  });

  app.post('/api/indisponibilidades', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req: AuthenticatedRequest, res) => {
    const dataInicio = typeof req.body?.dataInicio === 'string' ? req.body.dataInicio : '';
    const dataFim = typeof req.body?.dataFim === 'string' ? req.body.dataFim : '';
    const motivo = typeof req.body?.motivo === 'string' ? req.body.motivo.trim() : '';
    const reqVolId = req.body?.voluntarioId ? Number(req.body.voluntarioId) : null;

    if (!dataInicio || !dataFim || Number.isNaN(Date.parse(dataInicio)) || Number.isNaN(Date.parse(dataFim))) {
      return sendError(res, 400, 'Erro de Validação', 'Informe datas de início e término válidas.');
    }
    if (new Date(dataFim).getTime() <= new Date(dataInicio).getTime()) {
      return sendError(res, 400, 'Regra de Negócio', 'A data/hora de término da indisponibilidade deve ser posterior ao início.');
    }
    if (!motivo) {
      return sendError(res, 400, 'Erro de Validação', 'Motivo é obrigatório.');
    }

    const gestor = isGestor(req.auth);
    const volIdToken = req.auth?.voluntarioId ?? null;
    let alvoId: number | null;

    if (!gestor) {
      if (!volIdToken) {
        return sendError(res, 403, 'Acesso Negado', 'Seu usuário não possui vínculo com um cadastro de voluntário.');
      }
      if (reqVolId && reqVolId !== volIdToken) {
        return sendError(res, 403, 'Acesso Negado', 'Você só pode registrar indisponibilidades para o seu próprio perfil.');
      }
      alvoId = volIdToken;
    } else {
      alvoId = reqVolId ?? volIdToken;
      if (!alvoId) {
        return sendError(res, 400, 'Regra de Negócio', 'Informe o voluntário para registrar a indisponibilidade.');
      }
    }

    if (!db.voluntarios.some((v) => v.id === alvoId)) {
      return sendError(res, 404, 'Recurso Não Encontrado', 'Voluntário não encontrado.');
    }

    const nova: IndisponibilidadeRecord = {
      id: ++db.seq.indisponibilidades,
      voluntarioId: alvoId,
      dataInicio,
      dataFim,
      motivo,
    };
    db.indisponibilidades.push(nova);
    saveDatabase(db);
    return res.status(201).json(mapIndisponibilidadeResponse(nova));
  });

  app.delete('/api/indisponibilidades/:id', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req: AuthenticatedRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const idx = db.indisponibilidades.findIndex((i) => i.id === id);
    if (idx === -1) return sendError(res, 404, 'Recurso Não Encontrado', 'Indisponibilidade não encontrada.');

    const item = db.indisponibilidades[idx];
    if (!isGestor(req.auth) && item.voluntarioId !== req.auth?.voluntarioId) {
      return sendError(res, 403, 'Acesso Negado', 'Você só pode excluir suas próprias indisponibilidades.');
    }

    db.indisponibilidades.splice(idx, 1);
    saveDatabase(db);
    return res.status(204).send();
  });

  // =========================================================================
  // ESCALAS (/api/escalas)
  // =========================================================================
  app.get('/api/escalas/minhas', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req: AuthenticatedRequest, res) => {
    const volId = req.auth?.voluntarioId;
    if (!volId) {
      return res.json([]);
    }
    const list = db.escalas
      .filter((e) => e.voluntarioId === volId)
      .map(mapEscalaResponse)
      .sort((a, b) => new Date(a.eventoDataHoraInicio).getTime() - new Date(b.eventoDataHoraInicio).getTime());
    return res.json(list);
  });

  app.get('/api/escalas/evento/:eventoId', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req, res) => {
    const eventoId = parseId(req.params.eventoId);
    if (!eventoId) return sendError(res, 400, 'Erro de Validação', 'ID de evento inválido.');
    if (!db.eventos.some((ev) => ev.id === eventoId)) {
      return sendError(res, 404, 'Recurso Não Encontrado', 'Evento não encontrado.');
    }
    const list = db.escalas
      .filter((e) => e.eventoId === eventoId)
      .map(mapEscalaResponse)
      .sort((a, b) => a.areaNome.localeCompare(b.areaNome, 'pt-BR') || a.voluntarioNome.localeCompare(b.voluntarioNome, 'pt-BR'));
    return res.json(list);
  });

  app.post('/api/escalas', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const eventoId = Number(req.body?.eventoId);
    const areaId = Number(req.body?.areaId);
    const voluntarioId = Number(req.body?.voluntarioId);

    const evento = db.eventos.find((e) => e.id === eventoId);
    if (!evento) return sendError(res, 404, 'Recurso Não Encontrado', 'Evento não encontrado.');
    const area = db.areas.find((a) => a.id === areaId);
    if (!area) return sendError(res, 404, 'Recurso Não Encontrado', 'Área não encontrada.');
    const voluntario = db.voluntarios.find((v) => v.id === voluntarioId);
    if (!voluntario) return sendError(res, 404, 'Recurso Não Encontrado', 'Voluntário não encontrado.');

    const erro = validarAlocacao(evento, area, voluntario);
    if (erro) return sendError(res, 400, 'Regra de Negócio', erro);

    const nova: EscalaRecord = {
      id: ++db.seq.escalas,
      eventoId,
      areaId,
      voluntarioId,
      status: 'PENDENTE',
      dataUltimaAtualizacao: toLocalIso(new Date()),
    };
    db.escalas.push(nova);
    saveDatabase(db);
    return res.status(201).json(mapEscalaResponse(nova));
  });

  app.post('/api/escalas/auto-escalar', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req: AuthenticatedRequest, res) => {
    const voluntarioId = req.auth?.voluntarioId;
    if (!voluntarioId) {
      return sendError(res, 403, 'Acesso Negado', 'Seu usuário não possui vínculo com um cadastro de voluntário.');
    }

    const eventoId = Number(req.body?.eventoId);
    const areaId = Number(req.body?.areaId);

    const evento = db.eventos.find((e) => e.id === eventoId);
    if (!evento) return sendError(res, 404, 'Recurso Não Encontrado', 'Evento não encontrado.');
    if (new Date(evento.dataHoraFim).getTime() < Date.now()) {
      return sendError(res, 400, 'Regra de Negócio', 'Não é possível se escalar em um culto que já foi encerrado.');
    }

    const area = db.areas.find((a) => a.id === areaId);
    if (!area) return sendError(res, 404, 'Recurso Não Encontrado', 'Área não encontrada.');
    const voluntario = db.voluntarios.find((v) => v.id === voluntarioId);
    if (!voluntario) return sendError(res, 404, 'Recurso Não Encontrado', 'Voluntário não encontrado.');

    const ocupadas = db.escalas.filter(
      (e) => e.eventoId === evento.id && e.areaId === area.id && (e.status === 'PENDENTE' || e.status === 'CONFIRMADO'),
    ).length;
    if (ocupadas >= area.vagasPadraoPorEvento) {
      return sendError(res, 400, 'Regra de Negócio', `Todas as vagas para a área ${area.nome} neste culto já estão preenchidas.`);
    }

    const erro = validarAlocacao(evento, area, voluntario);
    if (erro) return sendError(res, 400, 'Regra de Negócio', erro);

    const nova: EscalaRecord = {
      id: ++db.seq.escalas,
      eventoId,
      areaId,
      voluntarioId,
      status: 'CONFIRMADO',
      dataUltimaAtualizacao: toLocalIso(new Date()),
    };
    db.escalas.push(nova);
    saveDatabase(db);
    return res.status(201).json(mapEscalaResponse(nova));
  });

  app.post('/api/escalas/evento/:eventoId/sugerir', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const eventoId = parseId(req.params.eventoId);
    if (!eventoId) return sendError(res, 400, 'Erro de Validação', 'ID de evento inválido.');
    const evento = db.eventos.find((e) => e.id === eventoId);
    if (!evento) return sendError(res, 404, 'Recurso Não Encontrado', 'Evento não encontrado.');

    const areasAtivas = db.areas
      .filter((a) => a.ativo)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

    const novasAlocacoes: ReturnType<typeof mapEscalaResponse>[] = [];
    const eventoStartTime = new Date(evento.dataHoraInicio).getTime();

    for (const area of areasAtivas) {
      const ocupadas = db.escalas.filter(
        (e) => e.eventoId === evento.id && e.areaId === area.id && (e.status === 'PENDENTE' || e.status === 'CONFIRMADO'),
      ).length;
      const vagasRestantes = area.vagasPadraoPorEvento - ocupadas;
      if (vagasRestantes <= 0) continue;

      const candidatos = db.voluntarios
        .filter((v) => v.ativo && v.areasIds.includes(area.id))
        .filter((v) => !existeConflitoHorario(v.id, evento.dataHoraInicio, evento.dataHoraFim))
        .filter((v) => !existeIndisponibilidade(v.id, evento.dataHoraInicio, evento.dataHoraFim));

      const comHistorico = candidatos.map((v) => {
        const historico = db.escalas
          .filter((e) => e.voluntarioId === v.id && e.areaId === area.id && (e.status === 'PENDENTE' || e.status === 'CONFIRMADO'))
          .map((e) => db.eventos.find((ev) => ev.id === e.eventoId))
          .filter((ev): ev is EventoRecord => Boolean(ev))
          .map((ev) => new Date(ev.dataHoraInicio).getTime())
          .filter((ts) => ts < eventoStartTime);

        const ultimaParticipacao = historico.length > 0 ? Math.max(...historico) : Number.NEGATIVE_INFINITY;
        return { voluntario: v, ultimaParticipacao };
      });

      comHistorico.sort(
        (a, b) =>
          a.ultimaParticipacao - b.ultimaParticipacao ||
          a.voluntario.nome.localeCompare(b.voluntario.nome, 'pt-BR'),
      );

      const escolhidos = comHistorico.slice(0, vagasRestantes);
      for (const { voluntario } of escolhidos) {
        const nova: EscalaRecord = {
          id: ++db.seq.escalas,
          eventoId: evento.id,
          areaId: area.id,
          voluntarioId: voluntario.id,
          status: 'PENDENTE',
          dataUltimaAtualizacao: toLocalIso(new Date()),
        };
        db.escalas.push(nova);
        novasAlocacoes.push(mapEscalaResponse(nova));
      }
    }

    saveDatabase(db);
    return res.json({
      eventoId: evento.id,
      eventoTitulo: evento.titulo,
      totalAlocacoesCriadas: novasAlocacoes.length,
      alocacoes: novasAlocacoes,
    });
  });

  app.patch('/api/escalas/:id/confirmar', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req: AuthenticatedRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const escala = db.escalas.find((e) => e.id === id);
    if (!escala) return sendError(res, 404, 'Recurso Não Encontrado', 'Alocação de escala não encontrada.');

    if (!isGestor(req.auth) && escala.voluntarioId !== req.auth?.voluntarioId) {
      return sendError(res, 403, 'Acesso Negado', 'Você só pode confirmar escalas atribuídas a você.');
    }
    if (escala.status === 'SUBSTITUIDO') {
      return sendError(res, 400, 'Regra de Negócio', 'Esta alocação já foi substituída e não pode ser confirmada.');
    }

    escala.status = 'CONFIRMADO';
    escala.dataUltimaAtualizacao = toLocalIso(new Date());
    saveDatabase(db);
    return res.json(mapEscalaResponse(escala));
  });

  app.patch('/api/escalas/:id/recusar', authenticate, requireRoles('ADMIN', 'LIDER', 'VOLUNTARIO'), (req: AuthenticatedRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const escala = db.escalas.find((e) => e.id === id);
    if (!escala) return sendError(res, 404, 'Recurso Não Encontrado', 'Alocação de escala não encontrada.');

    if (!isGestor(req.auth) && escala.voluntarioId !== req.auth?.voluntarioId) {
      return sendError(res, 403, 'Acesso Negado', 'Você só pode recusar escalas atribuídas a você.');
    }
    if (escala.status === 'SUBSTITUIDO') {
      return sendError(res, 400, 'Regra de Negócio', 'Esta alocação já foi substituída.');
    }

    escala.status = 'RECUSADO';
    escala.dataUltimaAtualizacao = toLocalIso(new Date());
    saveDatabase(db);
    return res.json(mapEscalaResponse(escala));
  });

  app.patch('/api/escalas/:id/substituir', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const escalaAtual = db.escalas.find((e) => e.id === id);
    if (!escalaAtual) return sendError(res, 404, 'Recurso Não Encontrado', 'Alocação de escala não encontrada.');
    if (escalaAtual.status === 'SUBSTITUIDO') {
      return sendError(res, 400, 'Regra de Negócio', 'Esta alocação já foi substituída anteriormente.');
    }

    const novoVoluntarioId = Number(req.body?.novoVoluntarioId);
    const substituto = db.voluntarios.find((v) => v.id === novoVoluntarioId);
    if (!substituto) return sendError(res, 404, 'Recurso Não Encontrado', 'Voluntário substituto não encontrado.');
    if (escalaAtual.voluntarioId === substituto.id) {
      return sendError(res, 400, 'Regra de Negócio', 'O voluntário substituto deve ser diferente do voluntário atual.');
    }

    const evento = db.eventos.find((ev) => ev.id === escalaAtual.eventoId)!;
    const area = db.areas.find((a) => a.id === escalaAtual.areaId)!;
    const erro = validarAlocacao(evento, area, substituto, escalaAtual.id);
    if (erro) return sendError(res, 400, 'Regra de Negócio', erro);

    escalaAtual.status = 'SUBSTITUIDO';
    escalaAtual.dataUltimaAtualizacao = toLocalIso(new Date());

    const novaEscala: EscalaRecord = {
      id: ++db.seq.escalas,
      eventoId: escalaAtual.eventoId,
      areaId: escalaAtual.areaId,
      voluntarioId: substituto.id,
      status: 'PENDENTE',
      dataUltimaAtualizacao: toLocalIso(new Date()),
    };
    db.escalas.push(novaEscala);
    saveDatabase(db);
    return res.json(mapEscalaResponse(novaEscala));
  });

  app.delete('/api/escalas/:id', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return sendError(res, 400, 'Erro de Validação', 'ID inválido.');
    const idx = db.escalas.findIndex((e) => e.id === id);
    if (idx === -1) return sendError(res, 404, 'Recurso Não Encontrado', 'Alocação de escala não encontrada.');
    db.escalas.splice(idx, 1);
    saveDatabase(db);
    return res.status(204).send();
  });

  app.get('/api/escalas/evento/:eventoId/texto-whatsapp', authenticate, requireRoles('ADMIN', 'LIDER'), (req, res) => {
    const eventoId = parseId(req.params.eventoId);
    if (!eventoId) return sendError(res, 400, 'Erro de Validação', 'ID de evento inválido.');
    const evento = db.eventos.find((e) => e.id === eventoId);
    if (!evento) return sendError(res, 404, 'Recurso Não Encontrado', 'Evento não encontrado.');

    const areasAtivas = db.areas
      .filter((a) => a.ativo)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const escalas = db.escalas.filter((e) => e.eventoId === eventoId && e.status !== 'SUBSTITUIDO');

    const lines: string[] = [
      '⛪ *ESCALA DE VOLUNTÁRIOS*',
      `📌 *${evento.titulo}*`,
      `🗓️ ${formatDatePtBr(evento.dataHoraInicio)}`,
      `⏰ ${formatTimePtBr(evento.dataHoraInicio)} às ${formatTimePtBr(evento.dataHoraFim)}`,
    ];

    if (evento.observacoes) {
      lines.push(`📝 _${evento.observacoes}_`);
    }
    lines.push('');

    for (const area of areasAtivas) {
      const listaArea = escalas
        .filter((e) => e.areaId === area.id)
        .map(mapEscalaResponse)
        .sort((a, b) => a.voluntarioNome.localeCompare(b.voluntarioNome, 'pt-BR'));

      const preenchidas = listaArea.filter((e) => e.status !== 'RECUSADO').length;
      lines.push(`🔹 *${area.nome}* (${preenchidas}/${area.vagasPadraoPorEvento})`);

      if (listaArea.length === 0) {
        lines.push('   • _Sem voluntários escalados_');
      } else {
        for (const item of listaArea) {
          const icone =
            item.status === 'CONFIRMADO'
              ? '✅'
              : item.status === 'PENDENTE'
                ? '⏳'
                : item.status === 'RECUSADO'
                  ? '❌'
                  : '🔄';
          lines.push(`   ${icone} ${item.voluntarioNome}`);
        }
      }
      lines.push('');
    }

    lines.push('🙏 _Por favor, confirme sua presença no aplicativo._');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.send(lines.join('\n'));
  });

  // =========================================================================
  // VITE MIDDLEWARE (DEV) OU ARQUIVOS ESTÁTICOS (PROD)
  // =========================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ServirEscala server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
