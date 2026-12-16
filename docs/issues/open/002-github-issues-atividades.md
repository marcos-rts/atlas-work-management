## Título

`feat(github): integrar Issues às atividades do Atlas`

## Objetivo

Permitir que uma Issue do GitHub vire uma atividade no Atlas com os dados preenchidos ou seja vinculada a uma atividade existente. Quando a Issue vinculada for fechada como concluída, concluir automaticamente a atividade correspondente.

## Contexto

O GitHub pessoal já lista as Issues do usuário, e as atividades do Atlas já têm campos para número e URL da Issue. Hoje, a equipe precisa copiar os dados ou preencher o vínculo manualmente e atualizar o status no Atlas quando o trabalho termina no GitHub.

## Escopo

### Incluído

- Na lista de Issues do GitHub pessoal, oferecer as ações **Criar atividade** e **Vincular a uma atividade existente**.
- Na criação, abrir o formulário com título, descrição, repositório, número e URL da Issue preenchidos. Sugerir o projeto do Atlas quando houver uma correspondência com o repositório e permitir revisão antes de salvar.
- No vínculo com uma atividade existente, permitir selecionar uma atividade que o usuário possa editar e gravar a referência da Issue, preservando os demais dados.
- Evitar vínculos duplicados da mesma Issue e oferecer **Abrir atividade** quando o usuário tiver acesso à atividade vinculada.
- Receber o evento de fechamento por webhook. Se o GitHub informar o motivo `completed`, marcar a atividade vinculada como **Concluída**, registrar a data de conclusão e identificar o GitHub como origem no histórico da atividade.
- Para fechamento como não planejada, duplicada ou sem motivo reconhecido, manter o status atual. Registrar o motivo no histórico quando estiver disponível. Todas as demais transições de status ficam a cargo da equipe.

### Fora de escopo

- Importação em lote e conversão de Pull Requests.
- Sincronização de comentários, edições, responsáveis, outros status ou reabertura.
- Alterações no GitHub a partir de ações realizadas no Atlas.

## Critérios de Aceite

- [ ] **Criar atividade** abre o formulário preenchido a partir da Issue, permite revisão e cria a atividade com o vínculo ao confirmar.
- [ ] Para uma Issue de repositório associado a um projeto acessível no Atlas, o formulário sugere esse projeto.
- [ ] **Vincular a uma atividade existente** permite escolher uma atividade editável e salva a referência da Issue sem criar outra atividade nem sobrescrever título, descrição ou status.
- [ ] Uma Issue já vinculada oferece **Abrir atividade** para quem tem acesso. Cliques repetidos e solicitações simultâneas preservam um único vínculo.
- [ ] Fechar a Issue vinculada com motivo `completed` conclui a atividade mesmo com o Atlas fechado no navegador. A conclusão recebe data e entrada no histórico, e o reenvio do evento evita registros duplicados.
- [ ] Fechamento por outro motivo, fechamento sem motivo e reabertura mantêm o status atual. As demais transições continuam disponíveis manualmente no Atlas.
- [ ] A API valida as permissões de acesso à Issue e à atividade. O webhook só processa eventos com assinatura válida.
- [ ] A documentação da integração descreve os dois fluxos, a configuração do webhook e a regra de conclusão automática.

## Dependências

- **APIs** — API de Issues do GitHub para carregar os dados e webhook `issues` com ação `closed` para receber o fechamento.
- **Banco de dados** — Persistência do vínculo pelo identificador da Issue, garantia de unicidade e registro no histórico da atividade.
- **Autenticação** — Conexão pessoal com o GitHub para consultar a Issue, permissões do Atlas para criar ou editar atividades e segredo da GitHub App para validar o webhook.
- **Outras issues** — Nenhuma dependência de outra issue identificada. A funcionalidade usa a integração GitHub pessoal e o cadastro de atividades existentes.
