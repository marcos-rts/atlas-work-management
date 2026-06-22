# Backend Express Scaffold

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

## Observação

Este scaffold não troca o front ainda. Ele prepara o corte para a próxima fase da migração documentada em `docs/migration/express-mysql-plan.md`.

## Próximo passo

A autenticação própria já está sendo preparada em `backend/src/routes/auth.ts` e será consumida pelo front na etapa seguinte.

## Próxima camada

A API de domínio já está sendo exposta em `backend/src/routes/projects.ts`, `backend/src/routes/requesters.ts`, `backend/src/routes/activities.ts` e `backend/src/routes/dashboard.ts`.
