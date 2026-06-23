# feat(api): vincular GitHub e colaboradores ao projeto com autopreenchimento nas atividades

## Tipo

`feat`

## Área

`api`

## Status

`closed`

## Resumo

Permitir que projetos armazenem vínculo com repositório GitHub e colaboradores, com autopreenchimento desses dados nas atividades vinculadas ao projeto.

## Contexto

A atividade agora pode herdar o vínculo GitHub a partir do projeto selecionado, mantendo o fluxo manual como fallback. O objetivo era reduzir retrabalho e evitar inconsistências entre projeto e atividade.

## Escopo entregue

- Vincular GitHub/repositório ao projeto
- Vincular colaboradores ao projeto
- Carregar automaticamente esses dados ao selecionar/abrir um projeto em uma atividade
- Persistir os relacionamentos no banco
- Ajustar backend e frontend para suportar o novo fluxo

## Fora de escopo

- Sincronização completa com GitHub
- Reestruturação total do módulo de projetos
- Mudanças amplas de permissão fora do necessário para essa funcionalidade

## Critérios de aceite atendidos

- É possível vincular GitHub ao projeto
- É possível vincular colaboradores ao projeto
- Ao selecionar um projeto em uma atividade, o GitHub vinculado é carregado automaticamente
- Ao selecionar um projeto em uma atividade, os colaboradores vinculados são carregados automaticamente
- Os vínculos são persistidos corretamente no banco de dados
- Backend/API e interface foram ajustados para suportar a funcionalidade
- A documentação foi atualizada

## Implementação

- Schema e persistência atualizados em `backend/migrations/001_init.sql`
- Contrato validado em `backend/src/domain/schemas.ts`
- Repositório SQL atualizado em `backend/src/domain/repository.ts`
- Tipos e client HTTP ajustados em `backend/src/domain/types.ts` e `src/integrations/api/domain.ts`
- Formulários de projeto e atividade atualizados em `src/routes/_authenticated/projects.tsx` e `src/routes/_authenticated/activities.tsx`

## Observação

O fluxo de login local, requesters e dashboard permanecem intactos.
