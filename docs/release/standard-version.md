# Release com standard-version

## Objetivo

Padronizar versionamento semântico e geração automática de changelog.

## Pré-requisitos

- O repositório precisa ter um campo `version` no `package.json`.
- O histórico de commits fica melhor quando segue Conventional Commits.
- O release deve ser executado a partir da raiz do projeto.

## Scripts

- `npm run release` ou `bun run release`
- `npm run release:bootstrap` para o primeiro release, quando ainda não existe tag
- `npm run release:dry` para simular sem alterar arquivos
- `npm run commitlint -- --from origin/main` para validar o histórico antes do release

## Commit guiado

- `npm run commit` abre o `standard-commit` e força a mensagem em formato Conventional Commits.
- O `commit-msg` hook via `yorkie` bloqueia mensagens fora do padrão.
- Isso ajuda o `standard-version` a gerar um changelog limpo e previsível.

## Fluxo recomendado

1. Escrever commits no padrão Conventional Commits.
2. Rodar `npm run commitlint -- --from origin/main` para validar a história de commits.
3. Rodar `npm run release:dry` para validar o changelog.
4. Rodar `npm run release` para gerar:
- nova versão em `package.json`
- entrada em `CHANGELOG.md`
- commit de release
- tag Git `vX.Y.Z`

## Bootstrap inicial

Como este projeto começou sem versionamento semântico explícito, o primeiro release deve usar:

```bash
npm run release:bootstrap
```

Isso cria a base inicial de changelog e tag sem exigir uma tag anterior.

## Convenção de commits

Exemplos úteis:

- `feat(auth): adiciona login local`
- `fix(api): corrige validação de atividades`
- `docs(release): atualiza changelog`
- `refactor(front): troca client do Supabase`

## Problemas comuns

### `standard-version` reclama de versão ausente
- Corrigir adicionando `version` no `package.json`.

### `npm run commit` não abre o fluxo guiado
- Confirme que `standard-commit` está instalado e que `prepare` executou `yorkie`.
- Se o hook não existir, rode `npm install` de novo para reinstalar os hooks.

### Changelog vazio
- O histórico não está em Conventional Commits.
- Novos commits devem seguir a convenção para o changelog ficar útil.

### Tag inexistente
- Use `bun run release:bootstrap` na primeira execução.

### Alterações locais não desejadas
- Garanta que o worktree esteja limpo antes do release.
