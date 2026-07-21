# refactor(api): tipar e fechar contratos restantes de payload

## Tipo

`refactor`

## Área

`api`

## Status

`closed`

## Resumo

Eliminar os últimos `Record<string, unknown>` e fechar contratos explícitos para payloads remanescentes da API.

## Contexto

A camada de domínio foi endurecida nos fluxos principais e os contratos soltos remanescentes foram substituídos por tipos explícitos próximos aos schemas.

## Escopo entregue

- Revisar payloads remanescentes da API.
- Substituir contratos soltos por tipos explícitos.
- Garantir consistência entre front, validação e persistência.

## Fora de escopo

- Alterar o comportamento de negócio.
- Mudar o schema do banco sem necessidade.
- Reimplementar fluxos já aprovados no smoke test.

## Critérios de aceite atendidos

- [x] Os payloads principais deixam de usar contratos soltos.
- [x] O TypeScript aponta divergências antes de chegar em runtime.
- [x] O front continua compilando sem ajuste manual do consumidor.
- [x] O comportamento funcional permanece o mesmo.

## Observações Técnicas

- Priorizar auth, dashboard e qualquer rota com maior superfície de erro.
- Manter os tipos próximos aos schemas Zod já existentes.

## Labels sugeridas

- `backlog`
- `priority:low`
- `area:api`

## PR esperado

- Branch sugerida: `issue/004-contratos-payloads`
- PR deve fechar esta issue com `Closes #<issue-number>`
