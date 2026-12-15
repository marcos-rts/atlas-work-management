# Deploy de produção

Há dois jeitos documentados de colocar o Atlas no ar:

1. **Node.js/npm sem Docker:** bom para quem já usa Node em uma VPS. PM2 mantém os processos ativos e Caddy cuida do domínio e do HTTPS.
2. **Docker Compose:** opção de containers com MySQL incluído.

Nos dois casos, a interface e a API ficam atrás do mesmo domínio. O navegador acessa `/api` no mesmo host, e a API e o banco não ficam expostos diretamente à internet.

## Node.js sem Docker

### Requisitos

- VPS Linux com acesso administrativo, domínio próprio e DNS apontando para o IP público.
- Node.js `24.24.0` e npm `11.21.3`.
- MySQL 8 ou MariaDB compatível, local ou gerenciado. A porta 3306 deve aceitar conexão a partir da VPS.
- Caddy instalado como serviço do sistema. Use os pacotes oficiais para [Ubuntu/Debian e outras distribuições](https://caddyserver.com/docs/install).
- Portas TCP 80 e 443 liberadas no firewall e no provedor. A porta UDP 443 é opcional.

### 1. Preparar o servidor

Crie um usuário de sistema dedicado para o Atlas e entre com ele. Mantenha o código do projeto, o processo PM2 e o arquivo privado de configuração sob essa mesma conta. A configuração do Atlas será salva em `~/.atlas/config.cfg`.

Clone o repositório no servidor e instale as dependências na raiz:

```sh
git clone URL_DO_REPOSITORIO atlas
cd atlas
npm ci
```

Gere os bundles de produção:

```sh
npm run build
```

O build gera o servidor Node do frontend em `.output/server/index.mjs` e compila a API em `backend/dist/`. Os comandos `npm start` e `npm run backend:start` executam esses artefatos separadamente.

### 2. Configurar processos persistentes com PM2

Instale PM2 globalmente e inicie as duas aplicações a partir da raiz do repositório:

```sh
npm install --global pm2
pm2 start ecosystem.config.cjs
pm2 status
```

O arquivo `ecosystem.config.cjs` inicia a API na porta interna 4000 e o frontend na porta 3000, ligado apenas ao loopback. Para reiniciar automaticamente após reboot, configure o startup e salve a lista de processos:

```sh
pm2 startup
# Execute o comando sudo que o próprio PM2 imprimir.
pm2 save
```

O PM2 precisa continuar rodando sob o usuário Linux dedicado do Atlas. O hook de startup do PM2 deve apontar para o Node instalado nessa conta; se atualizar a versão do Node, regenere esse hook. Consulte o [guia oficial de startup do PM2](https://doc.pm2.io/en/runtime/guide/startup-hook/) se mudar o usuário ou o gerenciador de versões.

### 3. Configurar domínio e HTTPS no Caddy

Antes, aponte o DNS `A` do domínio para a VPS e libere 80/443. Copie [Caddyfile.node](../../Caddyfile.node) para `/etc/caddy/Caddyfile` e troque:

- `atlas.seu-dominio.com` pelo seu domínio;
- `seu-email@seu-dominio.com` por um e-mail válido.

Valide e recarregue o serviço:

```sh
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

O Caddy encaminha `/api/*` para `127.0.0.1:4000`, o restante para `127.0.0.1:3000` e administra os certificados HTTPS. Não publique as portas 3000, 4000 ou 3306 no firewall.

### 4. Instalação inicial do Atlas

Abra `https://SEU-DOMINIO/install`. Leia o código de uso único nos logs da API:

```sh
pm2 logs atlas-api --lines 100
```

Procure por `First-run setup code`. Na tela de instalação, informe o host do banco alcançável pela VPS, a porta, o banco, usuário e senha. O usuário MySQL precisa conseguir usar o banco informado; se o banco ainda não existir, permita também a criação dele. O Atlas aplica todas as migrations e grava `DATABASE_URL` e `JWT_SECRET` no arquivo privado `~/.atlas/config.cfg`.

Depois da instalação, procure nos logs por `First administrator bootstrap code` e use o código em `/auth` para cadastrar o primeiro administrador. Proteja e limpe os logs de bootstrap de acordo com a política do servidor.

Confira a API pelo próprio domínio:

```sh
curl https://SEU-DOMINIO/api/ready
```

O retorno deve indicar `status: ready` e `database.reachable: true`.

### 5. Configurações opcionais

- **GitHub pessoal:** cadastre a GitHub App em **Gestão de usuários → GitHub pessoal**, usando a callback `https://SEU-DOMINIO/api/github/callback`. Cada usuário conecta a própria conta. Veja [integração GitHub](../integrations/github.md).
- **Recuperação de senha:** configure Resend, remetente verificado e endereço público em **Gestão de usuários**.
- **Repositório do projeto:** associe a URL GitHub no cadastro do projeto para mostrar a relação entre projeto, Issues e PRs.

### 6. Atualizar uma instalação Node

Faça um backup do banco e de `~/.atlas/config.cfg` antes da atualização. Entre no diretório do projeto como usuário do Atlas:

```sh
git pull
npm ci
npm run lint
npm run typecheck
npm test
npm run build
pm2 reload ecosystem.config.cjs --update-env
pm2 status
```

A API aplica migrations ao iniciar. Se a API não voltar a ficar online, consulte `pm2 logs atlas-api` antes de repetir o deploy.

### Backup e restauração sem Docker

Faça backup diário do banco e do arquivo `~/.atlas/config.cfg`. O arquivo guarda a URL do banco, o segredo das sessões e credenciais da integração; preserve-o com acesso restrito e cópia cifrada fora da VPS.

Backup MySQL:

```sh
mysqldump -u atlas_admin -p --single-transaction --routines --triggers atlas > atlas-backup.sql
```

Restauração em um banco já criado:

```sh
mysql -u atlas_admin -p atlas < atlas-backup.sql
```

### Diagnóstico sem Docker

```sh
pm2 status
pm2 logs atlas-api --lines 200
pm2 logs atlas-web --lines 200
sudo systemctl status caddy
sudo journalctl -u caddy -n 200 --no-pager
```

- **HTTPS não sai:** confirme DNS, portas 80/443 e `sudo journalctl -u caddy`.
- **Não abre `/install`:** confirme que API e frontend estão ativos com `pm2 status`; procure o código de instalação nos logs da API.
- **Banco não conecta:** confirme que o MySQL aceita conexões da VPS e que host, usuário e senha estão corretos.
- **GitHub retorna erro:** callback no GitHub, no Atlas e no domínio precisam coincidir exatamente.

## Docker Compose

### Requisitos

- VPS Linux com Docker Engine e Docker Compose v2.
- Domínio com DNS `A` (e `AAAA`, se houver IPv6) apontando para a VPS.
- Portas TCP 80 e 443 liberadas. UDP 443 é opcional.

Somente o proxy publica portas no host. Não exponha as portas 3000, 4000 ou 3306.

### Instalar

1. Clone o repositório no servidor.
2. Crie e edite o arquivo privado:

   ```sh
   cp .env.production.example .env.production
   ```

   Informe domínio, e-mail e senhas aleatórias diferentes para MySQL. `.env.production` está no `.gitignore`.

3. Construa e inicie os serviços:

   ```sh
   docker compose --env-file .env.production up -d --build
   docker compose --env-file .env.production ps
   ```

4. Abra `https://SEU-DOMINIO/install` e obtenha o código com:

   ```sh
   docker compose --env-file .env.production logs api
   ```

5. Use host `db`, porta `3306`, banco `atlas`, usuário `atlas_app` e o valor de `MYSQL_PASSWORD` do arquivo privado.
6. Copie dos logs o `First administrator bootstrap code` e cadastre o administrador em `/auth`.

O MySQL cria o banco, e o Atlas aplica as migrations e persiste a configuração no volume `atlas_config`.

### Atualizar

Faça backup e então atualize as imagens:

```sh
git pull
docker compose --env-file .env.production up -d --build
docker compose --env-file .env.production logs -f api
```

### Backup e restauração

Mantenha cópias diárias do banco e do volume `atlas_config`. Esse volume mantém a URL do banco, o segredo de sessão e as credenciais da GitHub App; sem ele, sessões deixam de validar e tokens GitHub não podem ser decifrados.

```sh
docker compose --env-file .env.production exec -T db sh -c 'exec mysqldump -u root -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines --triggers atlas' > atlas-backup.sql
docker compose --env-file .env.production exec -T db sh -c 'exec mysql -u root -p"$MYSQL_ROOT_PASSWORD" atlas' < atlas-backup.sql
```

Proteja os backups: o banco contém dados pessoais e de trabalho.

## Operação e limites

- A stack documentada é para uma instância. Rate limits ficam na memória de cada processo; não aumente réplicas da API sem movê-los para armazenamento compartilhado.
- Configure retenção de logs e monitore espaço em disco, estado do banco e validade dos backups.
- Faça um ensaio periódico de restauração. Ter um arquivo de backup sem testar a restauração não garante recuperação.
- O bootstrap de instalação e do primeiro administrador só deve ser usado uma vez. Não publique códigos de bootstrap.
