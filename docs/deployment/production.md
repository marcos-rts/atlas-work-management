# Deploy de produção

O caminho recomendado para este repositório é Docker Compose em um servidor Linux com IP público. A stack separa a interface SSR, a API Express e o MySQL; o Caddy publica um único domínio, encaminha `/api` para a API e emite/renova HTTPS automaticamente.

## Requisitos

- VPS ou servidor Linux com Docker Engine e Docker Compose v2.
- Um domínio próprio apontando por registro DNS `A` (e `AAAA`, se houver IPv6) para o IP público do servidor.
- Portas TCP 80 e 443 liberadas no firewall e no provedor. A porta UDP 443 é opcional e habilita HTTP/3.
- Um endereço de e-mail para avisos de certificados TLS.

Não exponha as portas 3000, 4000 ou 3306 à internet. Somente o proxy Caddy publica portas no host.

## Preparar e publicar

1. Clone o repositório no servidor e entre na pasta do projeto.
2. Crie o arquivo de produção a partir do modelo:

   ```sh
   cp .env.production.example .env.production
   ```

3. Edite `.env.production`: informe o domínio real, um e-mail válido e duas senhas aleatórias diferentes para o MySQL. Não versiona esse arquivo nem compartilhe os segredos.
4. Confirme que o DNS do domínio já resolve para o servidor e que as portas 80/443 estão liberadas.
5. Construa e inicie a stack:

   ```sh
   docker compose --env-file .env.production up -d --build
   docker compose --env-file .env.production ps
   ```

6. Acesse `https://SEU-DOMINIO/install`. Obtenha o código de instalação nos logs:

   ```sh
   docker compose --env-file .env.production logs api
   ```

   Procure por `First-run setup code`. Use o valor na tela de instalação e informe:

   | Campo | Valor |
   |---|---|
   | Host | `db` |
   | Porta | `3306` |
   | Banco | `atlas` |
   | Usuário | `atlas_app` |
   | Senha | Valor `MYSQL_PASSWORD` do arquivo privado `.env.production` |

   O container MySQL cria o banco `atlas`; o instalador aplica as migrations e grava a URL do banco e o segredo de sessão no volume privado `atlas_config`.

7. Após salvar, procure nos logs da API por `First administrator bootstrap code`. Use esse código em `/auth` para criar o primeiro administrador. Guarde o acesso e remova as linhas de log antigas quando sua política de retenção permitir.
8. Entre no Atlas e crie os demais usuários em **Gestão de usuários**.
9. Em `/api/ready`, confirme `status: ready` e `database.reachable: true`.

## Configurações dentro do Atlas

- **GitHub pessoal:** crie uma GitHub App, configure a callback como `https://SEU-DOMINIO/api/github/callback`, conceda apenas leitura para Issues e Pull requests, e informe Client ID, Client secret e callback em **Gestão de usuários → GitHub pessoal**. Cada usuário conecta sua própria conta.
- **Recuperação de senha:** configure o Resend com remetente verificado e URL pública `https://SEU-DOMINIO` em **Gestão de usuários**. Sem serviço de e-mail, os links de recuperação não chegarão às pessoas.
- **Repositórios:** associe a URL GitHub ao projeto do Atlas para que itens da integração apareçam com o projeto correspondente.

## Atualizações

Faça backup antes de atualizar. Depois faça `git pull` e reconstrua os serviços:

```sh
docker compose --env-file .env.production up -d --build
docker compose --env-file .env.production logs -f api
```

As migrations versionadas são aplicadas pela API ao iniciar. Se uma migration falhar, a API encerra a inicialização; verifique os logs e restaure o backup antes de tentar novamente.

## Backup e restauração

Faça backup diário do banco e mantenha cópia segura do volume `atlas_config`. Ele contém a configuração do banco, o segredo que assina as sessões e as credenciais do GitHub App. Sem a configuração original, as sessões deixam de validar e os tokens GitHub criptografados não podem ser decifrados.

Exemplo de backup lógico do MySQL, executado na pasta do projeto:

```sh
docker compose --env-file .env.production exec -T db sh -c 'exec mysqldump -u root -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines --triggers atlas' > atlas-backup.sql
```

Proteja e transfira o arquivo de backup por um meio privado; ele contém dados pessoais e de trabalho. Para restaurar em uma instalação com o banco já criado:

```sh
docker compose --env-file .env.production exec -T db sh -c 'exec mysql -u root -p"$MYSQL_ROOT_PASSWORD" atlas' < atlas-backup.sql
```

## Diagnóstico

```sh
docker compose --env-file .env.production ps
docker compose --env-file .env.production logs --tail=200 api
docker compose --env-file .env.production logs --tail=200 web
docker compose --env-file .env.production logs --tail=200 proxy
```

- **HTTPS não sai:** confira DNS, relógio do servidor e acesso externo às portas 80/443.
- **Não abre `/install`:** consulte o código nos logs da API e confirme que `atlas_config` ainda não tem uma instalação anterior.
- **Banco não conecta:** na tela do instalador, o host é `db` dentro da rede Docker, não `localhost`.
- **GitHub retorna erro:** callback no GitHub App, no Atlas e no domínio precisam ser idênticas; configure o domínio público sem barra final e confira as permissões da App.

## Limitações operacionais

- Compose é apropriado para uma primeira implantação de instância única, não substitui monitoramento, backup externo testado, alertas ou recuperação de desastre.
- O rate limiting atual vive no processo da API. Se executar múltiplas réplicas, mova o armazenamento de limites para um backend compartilhado.
- A instalação inicial e o primeiro administrador são bootstrap de uma única vez. Proteja os logs de inicialização e não publique códigos de bootstrap.
