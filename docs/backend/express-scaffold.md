# Backend Express

## O que existe agora

- Aplicação Express em TypeScript sob `backend/`.
- `GET /` retorna a identidade do serviço.
- `GET /api/health` retorna estado geral.
- `GET /api/ready` verifica se o banco foi configurado e responde de acordo.
- CORS, Helmet, cookie parser e logging já estão ligados.
- Conexão MySQL/MariaDB foi preparada com `mysql2` via `DATABASE_URL`.

## Como rodar

```bash
npm run backend:dev
```

## Variáveis de ambiente

Copie `backend/.env.example` para um arquivo local e ajuste os valores quando o banco estiver pronto.

O frontend consome a API em `src/integrations/api/`. As rotas de autenticação e domínio estão em `backend/src/routes/`; o modelo MySQL/MariaDB é mantido em `backend/migrations/`.
