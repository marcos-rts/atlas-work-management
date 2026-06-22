# Backend Domain API

## O que foi adicionado

- CRUD REST para `projects` em `backend/src/routes/projects.ts`.
- CRUD REST para `requesters` em `backend/src/routes/requesters.ts`.
- CRUD REST para `activities` em `backend/src/routes/activities.ts`.
- Resumo executivo em `backend/src/routes/dashboard.ts`.
- Repositório SQL em `backend/src/domain/repository.ts`.
- Validação de payload em `backend/src/domain/schemas.ts`.

## Endpoints

### Projects
- `GET /api/projects`
- `POST /api/projects`
- `PATCH /api/projects/:id`
- `DELETE /api/projects/:id`

### Requesters
- `GET /api/requesters`
- `POST /api/requesters`
- `PATCH /api/requesters/:id`
- `DELETE /api/requesters/:id`

### Activities
- `GET /api/activities`
- `POST /api/activities`
- `PATCH /api/activities/:id`
- `DELETE /api/activities/:id`

### Dashboard
- `GET /api/dashboard/summary`

## Observação

Todos os endpoints acima exigem sessão autenticada. Sem token/cookie válido, o backend responde `401`.
