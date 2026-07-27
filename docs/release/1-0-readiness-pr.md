## Título

`chore(release): fechar o Atlas para 1.0 com sistema de atenção operacional`

## Issue relacionada

Closes #005

## O que muda

- Adiciona uma camada de atenção operacional sobre o módulo de atividades.
- Torna o score de prioridade explicável para o usuário.
- Introduz alertas, SLA e escalonamento para itens críticos e atrasados.
- Expõe histórico/auditoria e comentários no fluxo principal.
- Completa métricas de operação no dashboard para refletir fluxo, gargalos e aging.
- Fecha contratos de API e adiciona testes de integração para auth, CRUD e dashboard.
- Atualiza a documentação para não vender backlog como funcionalidade entregue.

## Como testar

- Rodar `npm run backend:dev` e validar `GET /api/health` e `GET /api/ready`.
- Rodar `npm run dev` e navegar por dashboard, atividades, projetos e solicitantes.
- Criar uma atividade bloqueada, uma vencida e uma concluída para validar a fila de atenção.
- Conferir se o score de prioridade aparece com explicação e ordenação consistente.
- Executar a suíte de integração local e confirmar auth, CRUD principal e dashboard.
- Revisar README e docs para garantir que o texto corresponde ao que foi entregue.

## Checklist

- [ ] Build local executa sem erro
- [ ] Backend compila
- [ ] Fluxo afetado foi smoke testado
- [ ] Documentação atualizada quando necessário
- [ ] Sem código legado desnecessário

## Observações

- Este PR é um corte de fechamento da 1.0, não uma expansão genérica do escopo.
- Qualquer item que permanecer fora deve ser explicitamente empurrado para v2/v3 com documentação de backlog.
