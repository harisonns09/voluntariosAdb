# ServirEscala — Backend Java 21 + Quarkus 3

Sistema de backend em **Java 21 + Quarkus 3** para gestão de escalas de voluntários de igreja, com PostgreSQL, Flyway, autenticação JWT RSA (SmallRye JWT), RBAC por perfil (`ADMIN`, `LIDER`, `VOLUNTARIO`), validação de conflitos, rodízio justo e exportação formatada para WhatsApp.

---

## 1. Mapa Completo de Endpoints REST

| Método | Rota | Perfis Permitidos | Descrição | Exemplo de JSON (Entrada / Saída) |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | `@PermitAll` | Autentica usuário e retorna JWT RSA | In: `{"email":"admin@igreja.org","senha":"..."}` / Out: `{"token":"eyJ...","tipo":"Bearer","expiresIn":28800,"email":"admin@igreja.org","perfil":"ADMIN","voluntarioId":null}` |
| `POST` | `/api/auth/registrar` | `ADMIN` | Cadastra novo login vinculando perfil e voluntário opcional | In: `{"email":"maria@igreja.org","senha":"...","perfil":"VOLUNTARIO","voluntarioId":2}` / Out: `{"id":4,"email":"maria@igreja.org","perfil":"VOLUNTARIO","ativo":true,"voluntarioId":2,"voluntarioNome":"Maria Oliveira"}` |
| `GET` | `/api/auth/usuarios` | `ADMIN` | Lista todos os usuários cadastrados | Out: `[{"id":1,"email":"admin@igreja.org","perfil":"ADMIN","ativo":true,"voluntarioId":null,"voluntarioNome":null}]` |
| `PATCH` | `/api/auth/usuarios/{id}/status` | `ADMIN` | Ativa ou inativa um usuário | In: `{"ativo":false}` / Out: `UsuarioResponse` |
| `GET` | `/api/areas` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Lista áreas/ministérios (opcional `?apenasAtivas=true`) | Out: `[{"id":1,"nome":"Estacionamento","descricao":"...","vagasPadraoPorEvento":3,"ativo":true}]` |
| `GET` | `/api/areas/{id}` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Busca área por ID | Out: `AreaResponse` |
| `POST` | `/api/areas` | `ADMIN` | Cria nova área/ministério dinamicamente | In: `{"nome":"Mídia","descricao":"Projeção e transmissão","vagasPadraoPorEvento":2,"ativo":true}` |
| `PUT` | `/api/areas/{id}` | `ADMIN` | Atualiza dados e status da área | In: `AreaRequest` / Out: `AreaResponse` |
| `DELETE` | `/api/areas/{id}` | `ADMIN` | Desativa (ou remove sem vínculos) a área | `204 No Content` |
| `GET` | `/api/voluntarios/me` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Retorna perfil e áreas aptas do voluntário autenticado | Out: `VoluntarioResponse` (ou `204 No Content`) |
| `GET` | `/api/voluntarios` | `ADMIN`, `LIDER` | Lista voluntários (filtros `?areaId=` e `?apenasAtivos=true`) | Out: `[{"id":1,"nome":"João Silva","telefone":"5511999990001","email":"joao@igreja.org","ativo":true,"areasAptas":[{"id":1,"nome":"Estacionamento"}]}]` |
| `GET` | `/api/voluntarios/{id}` | `ADMIN`, `LIDER` | Detalha voluntário por ID | Out: `VoluntarioResponse` |
| `POST` | `/api/voluntarios` | `ADMIN`, `LIDER` | Cadastra voluntário e vincula áreas aptas | In: `{"nome":"Ana Paula","telefone":"5511999990008","email":"ana@igreja.org","ativo":true,"areasIds":[2,4]}` |
| `PUT` | `/api/voluntarios/{id}` | `ADMIN`, `LIDER` | Atualiza voluntário e suas áreas aptas | In: `VoluntarioRequest` / Out: `VoluntarioResponse` |
| `DELETE` | `/api/voluntarios/{id}` | `ADMIN`, `LIDER` | Desativa voluntário | `204 No Content` |
| `GET` | `/api/eventos` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Lista eventos/cultos ordenados por data | Out: `[{"id":1,"titulo":"Culto de Domingo - Manhã","dataHoraInicio":"2026-12-20T09:00:00","dataHoraFim":"2026-12-20T11:30:00","observacoes":"..."}]` |
| `GET` | `/api/eventos/{id}` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Detalha evento por ID | Out: `EventoResponse` |
| `POST` | `/api/eventos` | `ADMIN`, `LIDER` | Cria evento/culto | In: `{"titulo":"Culto de Domingo - Noite","dataHoraInicio":"2026-12-20T18:30:00","dataHoraFim":"2026-12-20T21:00:00","observacoes":"Chegar 30 min antes"}` |
| `PUT` | `/api/eventos/{id}` | `ADMIN`, `LIDER` | Atualiza evento | In: `EventoRequest` / Out: `EventoResponse` |
| `DELETE` | `/api/eventos/{id}` | `ADMIN` | Remove evento | `204 No Content` |
| `GET` | `/api/indisponibilidades` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Lista indisponibilidades (VOLUNTARIO vê apenas as próprias) | Out: `[{"id":1,"voluntarioId":1,"voluntarioNome":"João Silva","dataInicio":"...","dataFim":"...","motivo":"Viagem"}]` |
| `POST` | `/api/indisponibilidades` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Cadastra indisponibilidade (VOLUNTARIO apenas para si mesmo) | In: `{"voluntarioId":1,"dataInicio":"2026-12-24T00:00:00","dataFim":"2026-12-26T23:59:59","motivo":"Viagem em família"}` |
| `DELETE` | `/api/indisponibilidades/{id}` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Remove indisponibilidade (VOLUNTARIO apenas própria) | `204 No Content` |
| `GET` | `/api/escalas/minhas` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Lista escalas futuras/recentes do voluntário do JWT | Out: `EscalaResponse[]` |
| `GET` | `/api/escalas/evento/{eventoId}` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Lista todas as alocações de um evento | Out: `EscalaResponse[]` |
| `POST` | `/api/escalas` | `ADMIN`, `LIDER` | Escala voluntário em uma área de um evento | In: `{"eventoId":1,"areaId":1,"voluntarioId":1}` / Out: `EscalaResponse` |
| `POST` | `/api/escalas/auto-escalar` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Voluntário autenticado escolhe culto e área apta com vaga aberta | In: `{"eventoId":2,"areaId":1}` / Out: `EscalaResponse` (`CONFIRMADO`) |
| `POST` | `/api/escalas/evento/{eventoId}/sugerir` | `ADMIN`, `LIDER` | Gera e aplica rodízio justo automático para vagas em aberto | Out: `{"eventoId":1,"eventoTitulo":"...","totalAlocacoesCriadas":6,"alocacoes":[...]}` |
| `PATCH` | `/api/escalas/{id}/confirmar` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Confirma presença (VOLUNTARIO valida `voluntarioId` do JWT) | Out: `EscalaResponse` |
| `PATCH` | `/api/escalas/{id}/recusar` | `ADMIN`, `LIDER`, `VOLUNTARIO` | Recusa alocação (VOLUNTARIO valida `voluntarioId` do JWT) | Out: `EscalaResponse` |
| `PATCH` | `/api/escalas/{id}/substituir` | `ADMIN`, `LIDER` | Marca alocação como `SUBSTITUIDO` e cria alocação para substituto apto | In: `{"novoVoluntarioId":3}` / Out: `EscalaResponse` |
| `DELETE` | `/api/escalas/{id}` | `ADMIN`, `LIDER` | Remove alocação da escala | `204 No Content` |
| `GET` | `/api/escalas/evento/{eventoId}/texto-whatsapp` | `ADMIN`, `LIDER` | Retorna `text/plain` pronto para copiar no WhatsApp | Texto formatado com emojis agrupado por área |

---

## 2. Comandos OpenSSL (Chaves RSA PKCS#8 para SmallRye JWT)

Execute na raiz de `backend-quarkus/` antes de subir a aplicação:

```bash
mkdir -p src/main/resources/keys

# 1. Gerar chave privada RSA 2048 bits
openssl genrsa -out rsaPrivateKey.pem 2048

# 2. Extrair chave pública
openssl rsa -pubout -in rsaPrivateKey.pem -out src/main/resources/keys/publicKey.pem

# 3. Converter chave privada para PKCS#8 (obrigatório para SmallRye JWT)
openssl pkcs8 -topk8 -nocrypt -inform pem -in rsaPrivateKey.pem -outform pem -out src/main/resources/keys/privateKey.pem

# 4. Remover arquivo temporário PKCS#1
rm rsaPrivateKey.pem
```

Em produção, sobrescreva com variáveis de ambiente:
- `MP_JWT_VERIFY_PUBLICKEY_LOCATION`
- `SMALLRYE_JWT_SIGN_KEY_LOCATION`
- `QUARKUS_DATASOURCE_JDBC_URL`, `QUARKUS_DATASOURCE_USERNAME`, `QUARKUS_DATASOURCE_PASSWORD`

---

## 3. Credenciais Iniciais (Migration `V2__seed_data.sql`)

| Perfil | E-mail | Senha de Teste | Vínculo |
| :--- | :--- | :--- | :--- |
| `ADMIN` | `admin@igreja.org` | `Admin@123` | Nenhum (gestão geral) |
| `LIDER` | `lider@igreja.org` | `Lider@123` | Carlos Eduardo (id 2) |
| `VOLUNTARIO` | `joao@igreja.org` | `Voluntario@123` | João Silva (id 1) |

## 4. Como Executar

```bash
# Subir PostgreSQL local (exemplo com Docker)
docker run -d --name postgres-escala -e POSTGRES_DB=escala_igreja -e POSTGRES_USER=escala -e POSTGRES_PASSWORD=escala -p 5432:5432 postgres:16

# Executar em modo desenvolvimento Quarkus
./mvnw quarkus:dev
```

Swagger UI com autenticação Bearer JWT disponível em: `http://localhost:8080/q/swagger-ui`
