-- ============================================================================
-- V1__create_schema.sql
-- Schema relacional PostgreSQL para Sistema de Escala de Voluntários da Igreja
-- ============================================================================

CREATE TABLE areas (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(120) NOT NULL UNIQUE,
    descricao VARCHAR(500),
    vagas_padrao_por_evento INTEGER NOT NULL DEFAULT 1 CHECK (vagas_padrao_por_evento >= 1),
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE voluntarios (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(160) NOT NULL,
    telefone VARCHAR(30) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE voluntario_areas (
    voluntario_id BIGINT NOT NULL REFERENCES voluntarios(id) ON DELETE CASCADE,
    area_id BIGINT NOT NULL REFERENCES areas(id) ON DELETE CASCADE,
    PRIMARY KEY (voluntario_id, area_id)
);

CREATE TABLE usuarios (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(180) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL,
    perfil VARCHAR(20) NOT NULL CHECK (perfil IN ('ADMIN', 'LIDER', 'VOLUNTARIO')),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    voluntario_id BIGINT UNIQUE REFERENCES voluntarios(id) ON DELETE SET NULL
);

CREATE TABLE eventos (
    id BIGSERIAL PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    data_hora_inicio TIMESTAMP NOT NULL,
    data_hora_fim TIMESTAMP NOT NULL,
    observacoes VARCHAR(1000),
    CONSTRAINT chk_evento_periodo CHECK (data_hora_fim > data_hora_inicio)
);

CREATE TABLE indisponibilidades (
    id BIGSERIAL PRIMARY KEY,
    voluntario_id BIGINT NOT NULL REFERENCES voluntarios(id) ON DELETE CASCADE,
    data_inicio TIMESTAMP NOT NULL,
    data_fim TIMESTAMP NOT NULL,
    motivo VARCHAR(400) NOT NULL,
    CONSTRAINT chk_indisponibilidade_periodo CHECK (data_fim > data_inicio)
);

CREATE TABLE escalas (
    id BIGSERIAL PRIMARY KEY,
    evento_id BIGINT NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
    area_id BIGINT NOT NULL REFERENCES areas(id) ON DELETE RESTRICT,
    voluntario_id BIGINT NOT NULL REFERENCES voluntarios(id) ON DELETE RESTRICT,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDENTE'
        CHECK (status IN ('PENDENTE', 'CONFIRMADO', 'RECUSADO', 'SUBSTITUIDO')),
    data_ultima_atualizacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Índices para consultas de conflito de horário, rodízio justo e filtros frequentes
CREATE INDEX idx_eventos_data_hora_inicio ON eventos (data_hora_inicio);
CREATE INDEX idx_eventos_data_hora_fim ON eventos (data_hora_fim);
CREATE INDEX idx_eventos_periodo ON eventos (data_hora_inicio, data_hora_fim);

CREATE INDEX idx_indisponibilidades_voluntario_id ON indisponibilidades (voluntario_id);
CREATE INDEX idx_indisponibilidades_voluntario_periodo ON indisponibilidades (voluntario_id, data_inicio, data_fim);

CREATE INDEX idx_escalas_voluntario_id ON escalas (voluntario_id);
CREATE INDEX idx_escalas_evento_id ON escalas (evento_id);
CREATE INDEX idx_escalas_area_id ON escalas (area_id);
CREATE INDEX idx_escalas_voluntario_area_status ON escalas (voluntario_id, area_id, status);

CREATE INDEX idx_voluntario_areas_area_id ON voluntario_areas (area_id);
