# GitHub pessoal

O Atlas mantém uma conexão GitHub por usuário. Tokens, anotações do Diário e resultados de Issues e Pull Requests são sempre buscados pelo `user_id` da sessão; papel de administrador ou gestor não amplia esse acesso. O token nunca é enviado ao navegador e é armazenado criptografado no banco.

## Configurar a GitHub App

1. Crie uma **GitHub App** nas configurações de desenvolvedor da sua conta ou organização.
2. Ative o fluxo **User authorization (OAuth) during installation**.
3. Dê somente permissões de repositório **Read-only** para **Issues** e **Pull requests**. Metadata é leitura e necessária para identificar os repositórios.
4. Copie o Client ID e gere um Client secret.
5. Em **Atlas → Gestão de usuários → GitHub pessoal**, informe o Client ID, Client secret e Callback URL.
6. Cadastre exatamente a mesma Callback URL na GitHub App. Em desenvolvimento local, use `http://localhost:5173/api/github/callback`. Em produção, use `https://SEU-DOMINIO/api/github/callback`.
7. Cada pessoa abre **GitHub pessoal** no Atlas e autoriza a própria conta.

Se o Atlas estiver publicado em um domínio diferente da API, configure o endereço público do frontend para que o retorno após a autorização abra o Atlas correto.

## O que aparece

O modo GitHub consulta Issues ou PRs abertos/fechados atribuídos à conta ou criados por ela. Itens em repositórios já ligados a um projeto do Atlas exibem o nome desse projeto. O vínculo usa a URL de repositório existente no cadastro do projeto; não copia token ou conteúdo GitHub para outro usuário.

## Criar ou vincular uma atividade pela Issue

1. Em **GitHub pessoal → Issues**, encontre a Issue.
2. Use **Criar atividade** para revisar título, descrição e projeto sugerido antes de salvar. O Atlas guarda o número e a URL da Issue na atividade. O conteúdo que você salvar segue as permissões da atividade no Atlas, inclusive quando vier de um repositório privado.
3. Se a atividade já existe, use **Vincular a atividade** e selecione uma atividade que você possa editar. O Atlas salva a referência e registra o vínculo no histórico. Use esse fluxo também para ativar a integração de atividades em que a URL da Issue foi preenchida manualmente.
4. Depois de vincular, use **Abrir atividade** na lista para consultar a atividade diretamente.

## Configurar a conclusão automática

Em **Atlas → Gestão de usuários → GitHub pessoal**, escolha **Webhook** ou **Consulta a cada 2 minutos (Atlas privado)**. Instalações existentes ficam no modo **Webhook** até que a configuração seja alterada. A **Callback URL do login** continua sendo usada no fluxo de autorização da conta pessoal.

### Consulta periódica com o Atlas privado

1. Na GitHub App, abra **General → Private keys** e gere uma chave privada. A App precisa da permissão **Issues: Read-only** e deve estar instalada com acesso aos repositórios das Issues vinculadas.
2. No Atlas, selecione **Consulta a cada 2 minutos (Atlas privado)**, envie o arquivo `.pem` no campo **Chave privada da GitHub App** e salve. A chave fica no arquivo privado de configuração do servidor. O backend usa tokens temporários da instalação com permissão de leitura de Issues.
3. O servidor do Atlas precisa de acesso HTTPS de saída a `api.github.com`. Esse modo funciona com a aplicação restrita à rede privada e pode ser usado com o webhook desativado na GitHub App.

O backend consulta a cada dois minutos, mesmo sem usuários com sessão aberta. A rodada usa o estado atual da Issue. Um fechamento seguido de reabertura antes da próxima consulta pode passar despercebido. Um erro de rede ou de credenciais preserva os status do Atlas.

Para configurar via ambiente, use `GITHUB_ISSUE_SYNC_MODE=polling`, o `GITHUB_APP_CLIENT_ID` da App e o conteúdo PEM em `GITHUB_APP_PRIVATE_KEY`. Para controlar o modo pelo formulário, deixe essas definições de modo e chave a cargo da configuração salva pelo Atlas.

### Webhook

1. Na GitHub App, ative o webhook e informe `https://SEU-DOMINIO/api/github/webhook` como **Webhook URL**.
2. Selecione **Webhook** no Atlas e informe o mesmo segredo configurado na GitHub App. Também é possível configurar o segredo no servidor com `GITHUB_WEBHOOK_SECRET`.
3. Em **Subscribe to events**, selecione **Issues**. A permissão de leitura de Issues é suficiente. A GitHub App deve estar instalada com acesso aos repositórios que enviarão os eventos.

### Verificar com uma Issue de teste

Para verificar, vincule uma Issue aberta e feche-a como concluída no GitHub. O Atlas atualiza a atividade para **Concluída** com a data de fechamento e registra a origem no histórico. Fechamentos como não planejada ou duplicada ficam no histórico, e o status fica a cargo da equipe. As outras transições continuam manuais, inclusive reabertura. Se a Issue já estava fechada ao ser vinculada, o status da atividade permanece sob controle manual até um novo fechamento.

O Diário é privado. A ação **Virar atividade** pede confirmação e avisa que atividades seguem as permissões normais do Atlas. A nota original permanece no Diário.

As credenciais globais da GitHub App são salvas no arquivo privado de configuração do servidor. A conta GitHub e seus tokens são individuais. O Atlas solicita somente leitura; não cria, edita, fecha nem mescla Issues e PRs.
