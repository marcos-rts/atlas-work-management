# feat(auth): implementar reset de senha no backend Express

## Tipo

`feat`

## Área

`auth`

## Status

`open`

## Resumo

Adicionar o fluxo de recuperação e redefinição de senha ao backend Express para substituir o placeholder atual do front.

## Contexto

O projeto está em uso interno e o reset de senha não é necessário para o corte atual. A UI já mostra o fluxo como pendência, então o backlog precisa ficar documentado para a próxima fase.

## Escopo

- Solicitar recuperação por e-mail.
- Gerar token seguro e expiração.
- Validar token e permitir redefinição da senha.
- Invalidar sessões antigas quando a senha for alterada.

## Fora de escopo

- Google OAuth.
- Mudança no cadastro atual.
- Recuperação baseada em Supabase.

## Critérios de Aceite

- [ ] Usuário solicita recuperação com e-mail válido.
- [ ] Backend gera e valida token de redefinição.
- [ ] Senha pode ser redefinida com sucesso.
- [ ] Sessões antigas são invalidadas após troca de senha.
- [ ] A UI deixa de ser placeholder quando o fluxo estiver pronto.

## Observações Técnicas

- Definir mecanismo de entrega de e-mail antes da implementação final.
- Reaproveitar o modelo de sessão e hash de senha existentes.

## Labels sugeridas

- `backlog`
- `priority:medium`
- `area:auth`

## PR esperado

- Branch sugerida: `issue/002-reset-senha`
- PR deve fechar esta issue com `Closes #<issue-number>`
