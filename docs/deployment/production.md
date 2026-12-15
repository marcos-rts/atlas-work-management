# Deploy de produção

Há duas opções documentadas:

1. **Node.js/npm com PM2:** execução simples para teste privado em uma VM, sem Docker ou proxy externo.
2. **Docker Compose:** implantação pública com MySQL e proxy HTTPS incluídos.

O perfil PM2 usa HTTP e deve ficar restrito à rede privada. Para acesso público, use a opção Docker com HTTPS.

## Node.js e PM2 para teste privado

### Requisitos

- VM Linux alcançável apenas pela rede privada de teste.
- Node.js `24.24.0` e npm `11.21.3`.
- MySQL 8 ou MariaDB compatível, local ou gerenciado. A porta 3306 deve aceitar conexão a partir da VPS.
- PM2 instalado na conta Linux que executará o Atlas.

### 1. Preparar o servidor

Crie um usuário de sistema dedicado para o Atlas e entre com ele. Mantenha o código do projeto, o processo PM2 e o arquivo privado de configuração sob essa mesma conta. A configuração do Atlas será salva em `~/.atlas/config.cfg`.

Clone o repositório no servidor e instale as dependências na raiz:

```sh
git clone URL_DO_REPOSITORIO atlas
cd atlas
npm ci
```

Gere os bundles usados pela VM:

```sh
npm run build
```

O build gera o servidor Node do frontend em `.output/server/index.mjs` e compila a API em `backend/dist/`.

### 2. Iniciar a aplicação

Um único `npm start` inicia a API, a interface e um encaminhador Node interno para as chamadas `/api`. O PM2 executa esse comando como um processo:

```sh
npm install --global pm2
pm2 start npm --name atlas -- start
pm2 status
```

Abra `http://IP_DA_VM:3000/install`. Obtenha o código de uso único nos logs:

```sh
pm2 logs atlas --lines 100
```

Informe o host do banco alcançável pela VM, a porta, o nome do banco, usuário e senha. O Atlas aplica as migrations e salva a configuração privada em `~/.atlas/config.cfg`. O instalador mostra a confirmação quando as tabelas estiverem prontas; depois, use o código `First administrator bootstrap code` dos logs para cadastrar o administrador em `/auth`.

Libere a porta 3000 apenas para seu IP ou sub-rede privada. Não abra as portas 3001, 4000 ou 3306 para clientes. O modo PM2 usa HTTP e cookies sem o atributo `Secure`, por isso não o exponha à internet.

Para reiniciar automaticamente após reboot, configure o startup e salve o processo:

```sh
pm2 startup
# Execute o comando sudo que o próprio PM2 imprimir.
pm2 save
```

O PM2 deve rodar sob o usuário Linux dedicado do Atlas. Consulte o [guia oficial de startup do PM2](https://doc.pm2.io/en/runtime/guide/startup-hook/) se mudar o usuário ou o gerenciador de versões.

### 3. Atualizar a instalação de teste

Faça backup do banco e de `~/.atlas/config.cfg` antes da atualização. Entre no diretório como o usuário do Atlas:

```sh
git pull
npm ci
npm run lint
npm run typecheck
npm test
npm run build
pm2 restart atlas --update-env
pm2 status
```

A API aplica migrations ao iniciar. Se a aplicação não voltar a ficar online, consulte `pm2 logs atlas` antes de repetir o deploy.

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
pm2 logs atlas --lines 200
curl http://127.0.0.1:3000/api/health
```

- **Não abre `/install`:** confira se o processo `atlas` está online e se a porta 3000 está liberada apenas na rede privada. Use `pm2 logs atlas` para localizar o código de instalação.
- **Banco não conecta:** confirme que o MySQL aceita conexões da VPS e que host, usuário e senha estão corretos.
- **GitHub retorna erro:** a callback configurada na GitHub App precisa corresponder ao endereço público usado para acessar o Atlas.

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
