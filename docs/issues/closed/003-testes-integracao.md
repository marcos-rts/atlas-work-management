# test(api): adicionar testes de integração para auth, projects, requesters e activities

## Tipo

`test`

## Área

`tests`

## Status

`closed`

## Resumo

Cobrir os fluxos críticos da API Express com testes de integração para evitar regressão no caminho principal.

## Contexto

O corte atual foi validado com smoke test manual e a suíte de integração foi implementada para auth, CRUD, dashboard e reset de senha.

## Escopo entregue

- Testar cadastro, login, logout e `auth/me`.
- Testar CRUD de `projects`, `requesters` e `activities`.
- Testar filtros e update de atividade.
- Testar o resumo do dashboard.

## Fora de escopo

- Testes E2E completos no navegador.
- Testes de OAuth Google.
- Testes de reset de senha.

## Critérios de aceite atendidos

- [x] O backend tem suíte de integração para auth.
- [x] O backend tem suíte de integração para CRUD principal.
- [x] O dashboard possui validação automatizada.
- [x] A suíte roda em ambiente local sem intervenção manual.
- [x] Os testes documentam os comandos de execução.

## Observações Técnicas

- Preferência por testes com banco isolado de execução.
- Manter a suíte alinhada com os contratos atuais da API.

## Labels sugeridas

- `backlog`
- `priority:medium`
- `area:tests`

## PR esperado

- Branch sugerida: `issue/003-testes-integracao`
- PR deve fechar esta issue com `Closes #<issue-number>`
