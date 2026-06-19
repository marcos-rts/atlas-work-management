# Backend Auth Scaffold

## O que foi adicionado

- Rotas em `backend/src/routes/auth.ts`.
- JWT de sessão em cookie httpOnly.
- Persistência de sessões em tabela `sessions`.
- Cadastro, login, usuário atual e logout.
- Repositório MySQL/MariaDB para usuários, perfis, papéis e sessões.
- Migration SQL inicial em `backend/migrations/001_init.sql`.

## Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

## Observação

O front ainda não consome esses endpoints. A troca do cliente Supabase será feita nas próximas fases da migração documentada.
