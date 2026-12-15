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

O Diário é privado. A ação **Virar atividade** pede confirmação e avisa que atividades seguem as permissões normais do Atlas. A nota original permanece no Diário.

As credenciais globais da GitHub App são salvas no arquivo privado de configuração do servidor. A conta GitHub e seus tokens são individuais. O Atlas solicita somente leitura; não cria, edita, fecha nem mescla Issues e PRs.
