# chore(release): fechar o Atlas para 1.0 com sistema de atenção operacional

## Tipo

`chore`

## Área

`release`

## Status

`closed`

## Resumo

Fechar o escopo da 1.0 do Atlas com foco em transformar o que hoje é priorização básica em um sistema de atenção operacional, com visibilidade, confiabilidade e documentação consistente.

## Contexto

O produto já possui cadastro de atividades, projetos, solicitantes, score de prioridade, Kanban, dashboard e fluxo básico de auth. Para uma 1.0 convincente, ainda faltam camadas que deem sensação de produto completo e confiável: fila de atenção, explicabilidade do score, alertas, histórico operacional, métricas de fluxo e testes automatizados.

## Escopo entregue

- Fila de atenção priorizada para itens críticos, bloqueados, vencendo hoje e envelhecendo.
- Score de prioridade explicável e refletido na ordenação operacional.
- Alertas e mecanismos de escalonamento para atraso e bloqueio.
- Histórico/auditoria das principais mudanças de atividade.
- Comentários operacionais no fluxo principal.
- Métricas de operação e gargalos no dashboard.
- Cobertura de integração para auth, CRUD principal, atenção operacional, comentários e histórico.
- Documentação alinhada ao estado real do sistema.

## Fora de escopo

- Reescrever o backend do zero.
- Trocar o banco ou a stack principal.
- Substituir a autenticação e a autorização próprias do Atlas.
- Expandir integrações avançadas além do necessário para a 1.0.

## Critérios de Aceite

- [x] Existe uma fila de atenção com priorização operacional clara.
- [x] O score de prioridade é explicável na interface.
- [x] Há alertas ou mecanismos de escalonamento para atraso e bloqueio.
- [x] Existe histórico/auditoria das principais mudanças de atividade.
- [x] Comentários operacionais estão disponíveis no fluxo principal.
- [x] O dashboard mostra indicadores de fluxo além de volume bruto.
- [x] A suíte de integração cobre auth, CRUD principal e dashboard.
- [x] Os contratos de payload estão tipados e documentados.
- [x] README e docs não prometem capacidades inexistentes.

## Dependências

- API Express
- Banco MySQL/MariaDB
- Fluxo de atividades
- Dashboard executivo
- Suíte de testes
- Documentação e release notes

