# Arquitetura do Atlas

## Visão geral

O Atlas mantém a interface web, a API e o banco de dados em camadas separadas:

```text
React + TanStack Start
        |
        | HTTP /api
        v
Express + TypeScript
        |
        | mysql2
        v
MySQL ou MariaDB
```

## Frontend

- `src/routes/` contém as páginas file-based do TanStack Router.
- `src/integrations/api/` contém o cliente HTTP e os contratos usados pelas telas.
- `src/components/` contém o shell da aplicação e os componentes de interface.
- `vite.config.ts` declara diretamente os plugins de TanStack Start, React, Tailwind CSS e aliases do TypeScript.

## API e persistência

- `backend/src/app.ts` monta middleware e rotas Express.
- `backend/src/routes/` valida entradas e coordena os endpoints HTTP.
- `backend/src/domain/` implementa consultas e regras do domínio.
- `backend/src/auth/` implementa contas, sessões, papéis e recuperação de senha.
- `backend/migrations/` contém as alterações incrementais de schema, aplicadas pelo backend e registradas em `atlas_schema_migrations`.

## Execução local

1. Instale as dependências na raiz com `npm ci` usando Node `24.24.0` e npm `11.21.3`.
2. Inicie a API com `npm run backend:dev`.
3. Inicie a interface com `npm run frontend:dev`.
4. Configure o banco pela tela `/install` na primeira execução.

O proxy Vite encaminha `/api` para `http://localhost:4000`. Em outros ambientes, configure o endereço público da API conforme o deploy.
