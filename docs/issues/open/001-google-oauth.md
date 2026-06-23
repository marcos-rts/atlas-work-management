# feat(auth): reativar login com Google no backend Express

## Tipo

`feat`

## Área

`auth`

## Status

`open`

## Resumo

Plugar o fluxo de autenticação com Google no backend Express sem voltar a depender do Supabase/Lovable no caminho crítico.

## Contexto

O login local por e-mail e senha já está funcionando. O Google OAuth foi deixado como backlog explícito para o corte atual e precisa ser reintroduzido de forma isolada, com sessão própria em cookie.

## Escopo

- Implementar o fluxo OAuth com Google no backend Express.
- Persistir ou vincular o usuário ao retorno do provedor.
- Emitir a mesma sessão httpOnly usada pelo login local.
- Integrar o front com o novo fluxo.

## Fora de escopo

- Trocar a autenticação local existente.
- Reintroduzir Supabase ou Lovable.
- Alterar o modelo de permissões atual.

## Critérios de Aceite

- [ ] O usuário consegue iniciar login com Google pelo front.
- [ ] O backend recebe o callback do Google e emite sessão válida.
- [ ] O usuário autenticado cai no mesmo fluxo de `auth/me`.
- [ ] O logout continua funcionando com a sessão gerada pelo Google.
- [ ] O fluxo é documentado com comando de teste manual.

## Observações Técnicas

- Reutilizar `sessions`, `users` e `profiles` existentes.
- Manter compatibilidade com `credentials: include`.
- Evitar duplicar contas por e-mail.

## Labels sugeridas

- `backlog`
- `priority:medium`
- `area:auth`

## PR esperado

- Branch sugerida: `issue/001-google-oauth`
- PR deve fechar esta issue com `Closes #<issue-number>`
