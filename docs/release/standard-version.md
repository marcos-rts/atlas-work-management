# Versões e releases

O Atlas usa [standard-version](https://github.com/conventional-changelog/standard-version) para atualizar a versão SemVer, gerar `CHANGELOG.md`, criar o commit de release e criar uma tag Git `vX.Y.Z`. O processo é local: ele **não envia** commits nem tags ao GitHub.

## Qual tipo escolher

| Tipo | Quando usar | Exemplo |
|---|---|---|
| `patch` | Correção compatível, sem mudança de uso. | `0.2.3` → `0.2.4` |
| `minor` | Funcionalidade nova compatível. | `0.2.3` → `0.3.0` |
| `major` | Mudança incompatível ou que exige ajuste de configuração/API. | `0.2.3` → `1.0.0` |
| `alpha`, `beta`, `rc` | Prévia ainda em validação. | `0.2.4-beta.0` |

O projeto já possui tags até `v0.2.3`; não execute o bootstrap de primeiro release neste histórico.

## Antes de gerar a versão

1. Finalize e faça commit de todo o trabalho que deve entrar no release.
2. Use mensagens [Conventional Commits](https://www.conventionalcommits.org/), por exemplo:

   ```text
   fix(auth): corrige renovação da sessão
   feat(journal): adiciona busca de notas
   feat(api)!: exige o novo formato de configuração
   ```

   O `!` ou uma seção `BREAKING CHANGE:` no corpo identifica uma alteração incompatível para o bump automático.
3. Verifique o histórico e a prévia antes de alterar a versão:

   ```sh
   npm run commitlint -- --from origin/main
   npm run release:dry
   ```

   Para simular um tipo explícito, os argumentos podem ser passados ao script:

   ```sh
   npm run release:dry -- --release-as major
   npm run release:dry -- --prerelease rc
   ```

## Gerar um release estável

Use o bump automático com base nos commits desde a tag anterior:

```sh
npm run release
```

Ou escolha o nível manualmente:

```sh
npm run release:patch
npm run release:minor
npm run release:major
```

Os atalhos manuais prevalecem sobre o tipo sugerido pelos commits. Por exemplo, `release:minor` gera uma versão minor mesmo se os commits só tiverem `fix:`.

## Pré-lançamentos

Os atalhos abaixo criam pré-lançamentos beta para patch, minor ou major:

```sh
npm run release:prepatch
npm run release:preminor
npm run release:premajor
```

Para a prévia do próximo patch, os identificadores `alpha`, `beta` e `rc` também têm comandos próprios:

```sh
npm run release:alpha
npm run release:beta
npm run release:rc
```

Também há o comando geral `npm run release:pre`, equivalente à próxima prévia beta de patch. O padrão de sequência é `0.2.4-beta.0`, `0.2.4-beta.1` e assim por diante. O `standard-version` aceita combinar `--release-as` e `--prerelease` para controlar ambos.

Para promover uma versão já validada a estável, confira a prévia e informe a versão final explicitamente:

```sh
npm run release:dry -- --release-as 0.3.0
npm run release -- --release-as 0.3.0
```

Troque `0.3.0` pela versão que está promovendo.

## Publicar commit e tag

Depois de revisar `package.json`, `package-lock.json` e `CHANGELOG.md`, envie o commit e a tag criada:

```sh
git push origin SUA_BRANCH --follow-tags
```

Não use `--follow-tags` antes de revisar o changelog e o bump.

## Comandos de apoio

- `npm run release:dry`: simula o próximo bump automático sem editar ou commitar arquivos.
- `npm run release:dry -- --release-as minor`: simula um minor manual.
- `npm run release:dry -- --prerelease beta`: simula uma prévia.
- `npm run release:bootstrap`: somente para iniciar um histórico novo que ainda não tenha tag; ele cria a tag sem bump inicial.
- `npm run commit`: abre o formulário guiado para montar commits no padrão do projeto.
- `npm run commitlint -- --from origin/main`: valida commits entre a base e o estado atual.

Se a branch principal não se chama `main`, substitua `origin/main` pela referência correta.
