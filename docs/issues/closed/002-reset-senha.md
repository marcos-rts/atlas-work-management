# feat(auth): implementar reset de senha no backend Express

## Tipo

`feat`

## Área

`auth`

## Status

`closed`

## Resumo

Adicionar o fluxo de recuperação e redefinição de senha ao backend Express para substituir o placeholder atual do front.

## Contexto

O fluxo de reset de senha foi implementado no backend Express e integrado ao front. Esta issue foi mantida como documentação do backlog até a entrega do corte final.

## Escopo entregue

- Solicitar recuperação por e-mail.
- Gerar token seguro e expiração.
- Validar token e permitir redefinição da senha.
- Invalidar sessões antigas quando a senha for alterada.

## Fora de escopo

- Google OAuth.
- Mudança no cadastro atual.
- Recuperação fora do fluxo de autenticação da API.

## Critérios de aceite atendidos

- [x] Usuário solicita recuperação com e-mail válido.
- [x] Backend gera e valida token de redefinição.
- [x] Senha pode ser redefinida com sucesso.
- [x] Sessões antigas são invalidadas após troca de senha.
- [x] A UI deixa de ser placeholder quando o fluxo está pronto.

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
