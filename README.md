# Atlas

**Gestão de trabalho para equipes que precisam transformar demandas em entregas claras.**

O Atlas reúne projetos, atividades, responsáveis, prazos e indicadores em um espaço de trabalho simples. Foi construído como um produto web completo, com interface responsiva, API própria, autenticação por sessão e banco relacional.

<p align="center">
  <img src="docs/images/dashboard.png" alt="Dashboard do Atlas com indicadores de atividades e projetos" width="100%" />
</p>

## O que dá para fazer

- Acompanhar o trabalho no dashboard e visualizar atividades em lista ou Kanban.
- Organizar projetos e subprojetos, prazos, prioridades, tags e responsáveis.
- Classificar demandas com categorias, tipos, solicitantes e metas.
- Registrar mudanças das atividades e acompanhar indicadores operacionais.
- Guardar notas privadas no Diário pessoal e, quando fizer sentido, convertê-las em atividades.
- Conectar a própria conta GitHub para consultar Issues e Pull Requests em modo somente leitura.
- Administrar usuários com papéis de acesso: administrador, gestor e usuário.

O Diário e a conexão GitHub são privados por conta. Dados pessoais da integração são filtrados no backend pelo usuário autenticado.

## Tela do produto

**Visão geral:** alertas, prazos e indicadores em um só lugar.

![Dashboard do Atlas](docs/images/dashboard.png)

Veja também a [identidade visual do Atlas](docs/brand/identity.md), com versões da marca, paleta e arquivos vetoriais.

![Identidade visual do Atlas](public/brand/atlas-social.svg)

> A imagem atual foi capturada de uma instalação local com o espaço de trabalho vazio. Nenhum dado pessoal do Diário ou do GitHub está incluído.

## Como foi construído

```text
Navegador ── HTTPS ── Caddy ──┬── TanStack Start / React SSR
                              └── API REST Express ── MySQL
```

| Parte | Tecnologias |
|---|---|
| Interface | React 19, TanStack Start/Router, Tailwind CSS 4, Radix UI |
| Estado e dados | TanStack Query, formulários com Zod |
| Backend | Node.js, Express 5, TypeScript |
| Persistência | MySQL 8, migrations SQL incrementais |
| Sessão e segurança | Cookie `httpOnly`, proteção CSRF, RBAC, rate limiting |
| Operação | PM2, Caddy e HTTPS automático; Docker Compose opcional |

## Rodar localmente

### Requisitos

- Node.js `24.24.0` e npm `11.21.3` (fixados no `.nvmrc` e em `package.json`).
- MySQL 8 ou MariaDB compatível.

### Instalação

```sh
npm ci
```

Crie `backend/.env` a partir de [`backend/.env.example`](backend/.env.example). Para um banco já existente, informe pelo menos:

```dotenv
PORT=4000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=mysql://atlas_user:sua_senha@127.0.0.1:3306/atlas
JWT_SECRET=use-um-segredo-local-com-ao-menos-16-caracteres
```

Inicie API e interface em terminais separados:

```sh
npm run backend:dev
npm run dev
```

Acesse `http://localhost:5173`. A API aplica migrations ao iniciar e responde em `http://localhost:4000/api/health`. Também é possível iniciar sem banco configurado e usar `/install`; nesse caso, copie o código de instalação exibido no terminal da API.

## Executar em uma VM privada

Para testar o Atlas em uma VM privada sem Docker, um único comando `npm start` inicia a API, a interface e o encaminhamento interno de `/api`. O PM2 mantém esse processo ativo. Esse modo usa HTTP e é indicado apenas para uma rede privada de teste.

```sh
npm ci
npm run build
npm install --global pm2
pm2 start npm --name atlas -- start
pm2 startup
pm2 save
```

Abra `http://IP_DA_VM:3000/install` e informe o código exibido em `pm2 logs atlas`. A porta 3000 precisa estar acessível na rede privada; as portas 3001 e 4000 ficam internas. Consulte o [guia de operação](docs/deployment/production.md) para atualização e backup.

Para uma implantação pública com HTTPS, use a opção Docker Compose documentada no guia, que inclui o proxy TLS. Não exponha o perfil PM2 de teste diretamente à internet. Para containers, copie `.env.production.example` para `.env.production`, edite domínio e senhas, e rode `docker compose --env-file .env.production up -d --build`.

Não publique `.env.production`, `backend/.env`, logs de bootstrap ou backups do banco.

## Comandos úteis

```sh
npm run lint
npm run typecheck
npm run build
npm test
```

O teste de integração usa o runner nativo do Node e adaptadores em memória. `npm start` inicia a stack Node para teste privado; `npm run backend:start` continua disponível para executar a API isoladamente.

## Versionamento e releases

O projeto usa [Conventional Commits](.standard-commitrc.json) e [standard-version](docs/release/standard-version.md) para gerar `CHANGELOG.md`, atualizar versões e criar tags Git. Atalhos: `npm run release:patch`, `npm run release:minor`, `npm run release:major`, `npm run release:alpha`, `npm run release:beta` e `npm run release:rc`. Use `npm run release:dry` para conferir a prévia sem gravar alterações.

## Documentação

- [Deploy de produção](docs/deployment/production.md)
- [Configuração da integração GitHub](docs/integrations/github.md)
- [Arquitetura do backend](docs/backend/architecture.md)
- [API de domínio](docs/backend/domain-api.md)
- [Fluxo de releases](docs/release/standard-version.md)

## Estado do projeto

O Atlas está em desenvolvimento ativo. O repositório contém uma implantação de referência; URL pública, credenciais e hospedagem são configuradas por ambiente e não são incluídas no código.

## Licença

Uso interno / proprietário. Consulte o mantenedor antes de reutilizar o código.
