# Autenticação da API

## O que foi adicionado

- Rotas em `backend/src/routes/auth.ts`.
- Sessão em cookie `httpOnly`.
- Persistência de sessões em tabela `sessions`.
- Cadastro, login, usuário atual e logout.
- Repositório MySQL/MariaDB para usuários, papéis e sessões.
- Migration SQL inicial em `backend/migrations/001_init.sql`.

## Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

## Segurança e administração

- O primeiro administrador é criado com código temporário exibido nos logs da API.
- A API recarrega papéis e estado da conta em cada requisição autenticada.
- A recuperação de senha usa tokens de uso único com expiração curta.
