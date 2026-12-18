-- ============================================================================
-- V2__seed_data.sql
-- Dados iniciais: áreas, voluntários, vínculos de aptidão, eventos e usuários
-- Senhas de teste documentadas no README.md:
--   admin@igreja.org  -> Admin@123
--   lider@igreja.org  -> Lider@123
--   joao@igreja.org   -> Voluntario@123
-- ============================================================================

INSERT INTO areas (nome, descricao, vagas_padrao_por_evento, ativo) VALUES
    ('Estacionamento', 'Recepção de veículos e organização do pátio principal', 3, TRUE),
    ('Porta da Frente', 'Boas-vindas, entrega de boletins e acolhimento na entrada principal', 2, TRUE),
    ('Estacionamento de Baixo', 'Orientação de vagas e fluxo no anexo inferior', 2, TRUE),
    ('Kids', 'Cuidado, recepção e ensino infantil durante os cultos', 3, TRUE);

INSERT INTO voluntarios (nome, telefone, email, ativo) VALUES
    ('João Silva', '5511998112201', 'joao@igreja.org', TRUE),
    ('Carlos Eduardo', '5511998112202', 'lider@igreja.org', TRUE),
    ('Mariana Costa', '5511998112203', 'mariana@igreja.org', TRUE),
    ('Rafael Mendes', '5511998112204', 'rafael@igreja.org', TRUE),
    ('Beatriz Santos', '5511998112205', 'beatriz@igreja.org', TRUE),
    ('Lucas Ferreira', '5511998112206', 'lucas@igreja.org', TRUE),
    ('Fernanda Lima', '5511998112207', 'fernanda@igreja.org', TRUE),
    ('Gabriel Rocha', '5511998112208', 'gabriel@igreja.org', TRUE);

-- Vínculos de aptidão (N:N)
INSERT INTO voluntario_areas (voluntario_id, area_id) VALUES
    (1, 1), (1, 3), -- João: Estacionamento, Estacionamento de Baixo
    (2, 1), (2, 2), -- Carlos: Estacionamento, Porta da Frente
    (3, 2), (3, 4), -- Mariana: Porta da Frente, Kids
    (4, 1), (4, 3), -- Rafael: Estacionamento, Estacionamento de Baixo
    (5, 4),         -- Beatriz: Kids
    (6, 1), (6, 2), (6, 3), -- Lucas: Estacionamento, Porta da Frente, Estacionamento de Baixo
    (7, 2), (7, 4), -- Fernanda: Porta da Frente, Kids
    (8, 1), (8, 3); -- Gabriel: Estacionamento, Estacionamento de Baixo

-- Usuários iniciais com hash BCrypt válido (compatível com BcryptUtil)
INSERT INTO usuarios (email, senha_hash, perfil, ativo, voluntario_id) VALUES
    ('admin@igreja.org', '$2a$10$DntUCEPKih7fEUhGiNjvhe.MjOkY/cmaW74LdVlyOq5QFs/FPW9Sy', 'ADMIN', TRUE, NULL),
    ('lider@igreja.org', '$2a$10$sh0d5JVqlosHIk1Iyb85l.pAAdqIqlCT7O47GxyibcvN0py7TAYm.', 'LIDER', TRUE, 2),
    ('joao@igreja.org', '$2a$10$/0KaIDa0NcXjnb.y60petOfiOYR439YRsXfNNBHENN8RvphUSOeyW', 'VOLUNTARIO', TRUE, 1);

-- Eventos futuros de exemplo
INSERT INTO eventos (titulo, data_hora_inicio, data_hora_fim, observacoes) VALUES
    ('Culto de Domingo - Manhã', CURRENT_TIMESTAMP + INTERVAL '3 days' + TIME '09:00:00' - CURRENT_TIME, CURRENT_TIMESTAMP + INTERVAL '3 days' + TIME '11:30:00' - CURRENT_TIME, 'Chegar com 30 minutos de antecedência para oração da equipe.'),
    ('Culto de Domingo - Noite', CURRENT_TIMESTAMP + INTERVAL '3 days' + TIME '18:30:00' - CURRENT_TIME, CURRENT_TIMESTAMP + INTERVAL '3 days' + TIME '21:00:00' - CURRENT_TIME, 'Uniforme padrão do ministério. Briefing às 18h00.');

-- Escalas iniciais de exemplo para o primeiro evento
INSERT INTO escalas (evento_id, area_id, voluntario_id, status, data_ultima_atualizacao) VALUES
    (1, 1, 1, 'PENDENTE', CURRENT_TIMESTAMP),
    (1, 1, 4, 'CONFIRMADO', CURRENT_TIMESTAMP),
    (1, 2, 2, 'CONFIRMADO', CURRENT_TIMESTAMP),
    (1, 4, 3, 'PENDENTE', CURRENT_TIMESTAMP);
