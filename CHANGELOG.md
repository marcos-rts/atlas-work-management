# Changelog

Todas as mudanças relevantes deste projeto.

## [1.3.0](https://github.com/marcos-rts/atlas-work-management/compare/v1.2.0...v1.3.0) (2026-12-22)


### Documentação

* **brand:** adicionar documento de identidade visual do Atlas ([70a48d1](https://github.com/marcos-rts/atlas-work-management/commit/70a48d1aacd4be26181e0115616487eb89a1ccfd))


### Correções

* **app-layout:** atualizar cor do indicador ativo e substituir letra por logotipo ([7506fc8](https://github.com/marcos-rts/atlas-work-management/commit/7506fc8e8418741a1e78dc3ebeaee0dae4b8d3c0))


### Funcionalidades

* **activities:** adicionar funcionalidade de clonar issue do GitHub e atualizar status com motivo ([b61daa9](https://github.com/marcos-rts/atlas-work-management/commit/b61daa991dd3aefa0550340a4fb8a1de79b73f10))
* **activities:** ajustar tipo de issue para incluir apenas repositório, número e URL ([2575666](https://github.com/marcos-rts/atlas-work-management/commit/257566613f27a4cde626846b6b8df8c28a7890a3))
* **activities:** permitir author_id nulo em comentários e adicionar status_reason em atividades ([dd01ad1](https://github.com/marcos-rts/atlas-work-management/commit/dd01ad162a11662107b175463439d6bd3ea8ebb2))
* **activities:** refatorar atualização de atividades com transações e validação de status ([997519f](https://github.com/marcos-rts/atlas-work-management/commit/997519fa3291289c74743407e5d8a124baa8a964))
* **brand:** adicionar novos ícones e logotipos para a identidade visual do Atlas ([91d8287](https://github.com/marcos-rts/atlas-work-management/commit/91d8287d076a24669b97c71031608696bc18611a))
* **comments:** permitir author_id nulo em comentários de atividades e atualizar função de criação ([40524f1](https://github.com/marcos-rts/atlas-work-management/commit/40524f1b48766a54021ca1b896da6e8ecd9cca12))
* **comments:** permitir author_id nulo em comentários e ajustar consultas relacionadas ([8e866e9](https://github.com/marcos-rts/atlas-work-management/commit/8e866e9fc25d7c5beb3c9178957835b2f9842282))
* **migrations:** adicionar alteração na coluna author_id da tabela comments  [#17](https://github.com/marcos-rts/atlas-work-management/issues/17) ([ff04360](https://github.com/marcos-rts/atlas-work-management/commit/ff04360c1a08e8564ae0fc6d3128f32a1f4a39e8))
* **public:** adicionar favicon e manifest para suporte a PWA ([4a25b46](https://github.com/marcos-rts/atlas-work-management/commit/4a25b4647a5480d25beed7ba246470a6522eb36c))
* **readme:** adicionar seção sobre identidade visual com links e imagens ([b8fa527](https://github.com/marcos-rts/atlas-work-management/commit/b8fa5272cae0384365c5ffea6e725209309c6f63))
* **routes:** atualizar metadados e ícones para melhorar a identidade visual e SEO ([2a76b9e](https://github.com/marcos-rts/atlas-work-management/commit/2a76b9ee5a0161bb618addf9c309b7b787ab3ee2))
* **styles:** adicionar novas variáveis de cor para a identidade visual do Atlas ([0f62a03](https://github.com/marcos-rts/atlas-work-management/commit/0f62a0366d4d079ff2abdb5f7c6dda6fd7f2f4f8))
* **tests:** adicionar status_reason em atividades e validar comentários relacionados ([8105e9e](https://github.com/marcos-rts/atlas-work-management/commit/8105e9e2c443f92b801807df1ceca291c3e545b6))


### Manutenção

* ***merge:** merge branch ([9134ef6](https://github.com/marcos-rts/atlas-work-management/commit/9134ef6b84a2b321dd95222023923b1a0c3778bb))

## [1.2.0](https://github.com/marcos-rts/atlas-work-management/compare/v1.1.1...v1.2.0) (2026-12-16)


### Documentação

* **github:** adicionar instruções para criar e vincular atividades ([a634823](https://github.com/marcos-rts/atlas-work-management/commit/a634823e472531a5033248a8e3985ca049546ef1)), closes [#15](https://github.com/marcos-rts/atlas-work-management/issues/15)
* **github:** adicionar suporte para configuração ([5f8dae5](https://github.com/marcos-rts/atlas-work-management/commit/5f8dae5d3cd343be2ba646b078d6b9e622cee1ff))
* **issue:** abertura da issue ([942365b](https://github.com/marcos-rts/atlas-work-management/commit/942365b9b83cdb0488f8aaff7a3023861a5fa9e1)), closes [#15](https://github.com/marcos-rts/atlas-work-management/issues/15)


### Funcionalidades

* adicionar colunas para integração de issues do GitHub nas atividades [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([02a2022](https://github.com/marcos-rts/atlas-work-management/commit/02a2022f45f6fbfdf71091294bd3d03c6958cdbe))
* adicionar suporte para GITHUB_WEBHOOK_SECRET na configuração do ambiente [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([eb4ac31](https://github.com/marcos-rts/atlas-work-management/commit/eb4ac31fd2c40ff39c9f3223be55e25cd726ae54))
* **github:** adicionar diálogo ([038e3cd](https://github.com/marcos-rts/atlas-work-management/commit/038e3cd11469a3f758f895737fdd58cbdc736b85)), closes [#15](https://github.com/marcos-rts/atlas-work-management/issues/15)
* **github:** adicionar diálogo ([a512fe4](https://github.com/marcos-rts/atlas-work-management/commit/a512fe4879187939d6633d6c4ee5d3cf140ff996)), closes [#15](https://github.com/marcos-rts/atlas-work-management/issues/15)
* **github:** adicionar rota para webhook do GitHub na aplicação [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([465eb3f](https://github.com/marcos-rts/atlas-work-management/commit/465eb3fdade67414d96ac94ca72faaf1d5c56e25))
* **github:** adicionar suporte para chave privada do GitHub e modo de sincronização de Issues [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([1e3edb5](https://github.com/marcos-rts/atlas-work-management/commit/1e3edb58a8d30c4eee4031feef61b30787b75638))
* **github:** adicionar suporte para configuração de modo de sincronização de issues [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([f6d6789](https://github.com/marcos-rts/atlas-work-management/commit/f6d6789ffdce06730ed569b4b3f85bdeec943227))
* **github:** adicionar suporte para consulta de atividades vinculadas a issues do GitHub [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([0453886](https://github.com/marcos-rts/atlas-work-management/commit/045388673d117b0fe32127d45a6b4b1af4d6b847))
* **github:** adicionar suporte para modo de sincronização de issues na configuração do GitHub [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([e5d9a9a](https://github.com/marcos-rts/atlas-work-management/commit/e5d9a9a05e52395305ec78d7f8a7e25572d10674))
* **github:** adicionar suporte para vinculação ([039f69d](https://github.com/marcos-rts/atlas-work-management/commit/039f69d8da459ebecdd1b368306b1d991a8382ad)), closes [#15](https://github.com/marcos-rts/atlas-work-management/issues/15)
* **github:** adicionar verificação para modo de sincronização de Issues no webhook [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([67dcc2c](https://github.com/marcos-rts/atlas-work-management/commit/67dcc2cab580bb9954fb0fa31620b3d29fdca9e8))
* **github:** implementar cliente para integração com instalações do GitHub [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([3da3cb9](https://github.com/marcos-rts/atlas-work-management/commit/3da3cb9cb92cd1451f44fb97b0b292dd3a30d4ea))
* **github:** implementar polling de Issues do GitHub [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([62e1201](https://github.com/marcos-rts/atlas-work-management/commit/62e1201aab552aa1713357cbbf08b8802aeaaf13))
* **github:** implementar webhook para fechamento de issues do GitHub [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([f393274](https://github.com/marcos-rts/atlas-work-management/commit/f3932747360f83ea6452bbf43e405fbf530ee713))
* **github:** iniciar polling de Issues do GitHub ao iniciar o servidor [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([70923bb](https://github.com/marcos-rts/atlas-work-management/commit/70923bb6d329afd1dbba8afc15ab7e86308363fa))
* **github:** integrar campos de issues do GitHub nas atividades [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([1d7acd3](https://github.com/marcos-rts/atlas-work-management/commit/1d7acd384d118f15972bfbff00ab28317408e914))
* **github:** integrar importação e vinculação de Issues do GitHub nas atividades [#15](https://github.com/marcos-rts/atlas-work-management/issues/15) ([9fc5f1d](https://github.com/marcos-rts/atlas-work-management/commit/9fc5f1dc2c38c8acc8690193fa04233283898fd2))
* integrar atividades do GitHub com Issues ([42f9855](https://github.com/marcos-rts/atlas-work-management/commit/42f985543870866b5aaff350254042740baf51cd)), closes [#15](https://github.com/marcos-rts/atlas-work-management/issues/15)


### Manutenção

* **merge:** merge branchs ([24021b9](https://github.com/marcos-rts/atlas-work-management/commit/24021b91915d3af6b24d2412d0eaf943a31615e5)), closes [#15](https://github.com/marcos-rts/atlas-work-management/issues/15)

### [1.1.1](https://github.com/marcos-rts/atlas-work-management/compare/v1.1.0...v1.1.1) (2026-12-15)


### Funcionalidades

* adicionar validação para inserções de atividades no InMemoryMysqlPool [#13](https://github.com/marcos-rts/atlas-work-management/issues/13) ([9822ae7](https://github.com/marcos-rts/atlas-work-management/commit/9822ae7b9f3663923710c1764e1f55cde5bbf91b))
* ajustar a inserção de dados na função createActivity para melhor formatação [#13](https://github.com/marcos-rts/atlas-work-management/issues/13) ([2b0e500](https://github.com/marcos-rts/atlas-work-management/commit/2b0e500caae73c9e37a7762b27108ef3abe1d240))

## [1.1.0](https://github.com/marcos-rts/atlas-work-management/compare/v1.0.2...v1.1.0) (2026-12-15)


### Documentação

* atualizar a documentação de deploy ([d3d7791](https://github.com/marcos-rts/atlas-work-management/commit/d3d77911226a36c4f1a2ebc1d6d5c82bbe308981))


### Manutenção

* remover arquivos de configuração obsoletos do projeto ([2e9f8dc](https://github.com/marcos-rts/atlas-work-management/commit/2e9f8dc75a3b60cf17fb10f6c890a83618393014))


### Funcionalidades

* adicionar script para iniciar a VM com suporte a múltiplos serviços ([989ca9b](https://github.com/marcos-rts/atlas-work-management/commit/989ca9b78e4b202aaba4f2a6681d070f974a8d95))
* atualizar script de inicialização para usar start-vm.mjs ([1e6934a](https://github.com/marcos-rts/atlas-work-management/commit/1e6934a9acca3a34501e2b1c25ba784d7272e76e))
* atualizar seção de execução em VM privada no README ([ae4b359](https://github.com/marcos-rts/atlas-work-management/commit/ae4b3594ed3dc3733ca0a0d412d36c8a48baff79))
* atualizar tipo de dados para valores de consulta no endpoint de notas ([1523202](https://github.com/marcos-rts/atlas-work-management/commit/15232025bb06111d1665ab15070f85b2947bb958))

### [1.0.2](https://github.com/marcos-rts/atlas-work-management/compare/v1.0.1...v1.0.2) (2026-12-15)


### Refatoração

* melhorar a lógica de salvamento de notas no JournalPage ([8192ceb](https://github.com/marcos-rts/atlas-work-management/commit/8192ceb477ccfe9dc7d2dfedfac88cc91e7b4861))

### [1.0.1](https://github.com/marcos-rts/atlas-work-management/compare/v1.0.0...v1.0.1) (2026-12-15)


### Refatoração

*  UI components for consistency and readability ([9aa915f](https://github.com/marcos-rts/atlas-work-management/commit/9aa915f6bc20d50968d3288b53fb4bd22310c767))
* melhorar a formatação e a legibilidade do código em personal.ts ([fdd4a92](https://github.com/marcos-rts/atlas-work-management/commit/fdd4a9207391994f8ead2c50e536be15e6bdc0d9))
* melhorar a legibilidade do código em confirm-action.tsx ([14e8826](https://github.com/marcos-rts/atlas-work-management/commit/14e8826cb780c7dbbc6aeb094b8f8664c8380346))

## [1.0.0](https://github.com/marcos-rts/atlas-work-management/compare/v0.2.3...v1.0.0) (2026-12-15)


### Correções

* **prettier:** adicionar configuração de endOfLine ao arquivo .prettierrc ([6d52ab1](https://github.com/marcos-rts/atlas-work-management/commit/6d52ab17ff7155f828bffad129ae5bde8435b9bc))
* **vite:** corrigir configuração de proxy para preservar o cabeçalho Host do navegador ([2b0ee61](https://github.com/marcos-rts/atlas-work-management/commit/2b0ee61009ebd0b03a6ae91c97a32bd08e2f3f8f))


### Refatoração

* **catalogs:** tornar a função de mutação de salvamento assíncrona ([e024b45](https://github.com/marcos-rts/atlas-work-management/commit/e024b45f9ddbbaa71d808a7f1e30f2b01d5f64c7))
* **dashboard:** melhorar a legibilidade e a estrutura do código ([ce9b006](https://github.com/marcos-rts/atlas-work-management/commit/ce9b006cbbb8ffa98b6067c42c5d0df77e25182a))
* **docs:** ajustar exemplo de commit para cliente da API ([8801e80](https://github.com/marcos-rts/atlas-work-management/commit/8801e80a84e5161694e663b3451ad6ccc97eba64))
* **goals:** melhorar a estrutura da consulta de atividades ([c2027b2](https://github.com/marcos-rts/atlas-work-management/commit/c2027b2f4d8f285ef9b4381d9017366a7be2aaa2))
* reorganizar configuração do Vite para melhor legibilidade e manutenção ([8e16a69](https://github.com/marcos-rts/atlas-work-management/commit/8e16a69bed3303e008fe474c8b62c3b10f3432c0))


### Manutenção

* [@lovable](https://github.com/lovable).dev/vite-tanstack-config from devDependencies in package.json ([7d22342](https://github.com/marcos-rts/atlas-work-management/commit/7d22342252c7647f9f6fe80c4fe3532b0b4095c9))
* adicionar configuração de CI com etapas para lint, typecheck e build ([5a3015e](https://github.com/marcos-rts/atlas-work-management/commit/5a3015ec9cb34a69984d496d7cf8cd9bea71d821))
* bunfig.toml configuration file and its contents ([bb9837a](https://github.com/marcos-rts/atlas-work-management/commit/bb9837a01726c22ac86b9ea1d858037a634bec11))
* **docs:** atualizar escopo de recuperação de senha e atenção operacional ([e22d5de](https://github.com/marcos-rts/atlas-work-management/commit/e22d5de7f49241f3a8e89c9c29940105368b87ed))
* **docs:** remover documento obsoleto sobre migração para Express + MySQL ([03605ca](https://github.com/marcos-rts/atlas-work-management/commit/03605ca3a774d97fef9a2f7537c10f960ba0acf3))
* remover arquivo de configuração do Supabase ([68123e7](https://github.com/marcos-rts/atlas-work-management/commit/68123e74e183afdd8843b6d1db814bb5e1397d94))
* remover arquivo project.json obsoleto ([90a0c23](https://github.com/marcos-rts/atlas-work-management/commit/90a0c2370315fed139c559963489137032fc8fa6))
* remover configuração de servidor obsoleta ([3f7a634](https://github.com/marcos-rts/atlas-work-management/commit/3f7a6347a55e89e1c811f43582f0538b7479a822))
* remover entradas obsoletas do Wrangler e Cloudflare do .gitignore ([a1ab362](https://github.com/marcos-rts/atlas-work-management/commit/a1ab362d4b908066c32ebb9d2b513ab23405928d))
* remover exemplo de função de servidor obsoleto ([f1d575d](https://github.com/marcos-rts/atlas-work-management/commit/f1d575dcd7211be707a3a2327121882e21375dfe))
* remover migrações obsoletas do banco de dados ([043a1fa](https://github.com/marcos-rts/atlas-work-management/commit/043a1fa98c51b629bd978328e98f3a211975a91a))


### Funcionalidades

* **activities:** refatorar lógica de upsert e normalizar payload de atividades ([0263895](https://github.com/marcos-rts/atlas-work-management/commit/026389522d4d3a7d4a759d9473e9d27052dc3880))
* add GitHub integration and personal journal features ([45b96c3](https://github.com/marcos-rts/atlas-work-management/commit/45b96c363f378d3b4a009fe2773382121aec400c))
* adicionar arquivo de exemplo de configuração para ambiente de produção ([8c94f29](https://github.com/marcos-rts/atlas-work-management/commit/8c94f29a09547f9c7eabe921bd8d768d43be5626))
* adicionar arquivos de configuração do ambiente de produção ao .gitignore ([30fbe9e](https://github.com/marcos-rts/atlas-work-management/commit/30fbe9e2bc45921ecdb0ecb083611bead335cc83))
* adicionar arquivos Docker e configuração do Compose para serviços de API e Web ([5d8c0b2](https://github.com/marcos-rts/atlas-work-management/commit/5d8c0b2436a3e7ca8ff593e49fc917c1ef5bfbbc))
* adicionar componente de confirmação de ação ([cc87c49](https://github.com/marcos-rts/atlas-work-management/commit/cc87c49015136fcf4ac95e5c615732c0770d4dcb))
* adicionar configuração do Caddy para gerenciamento de proxy reverso ([72b79ab](https://github.com/marcos-rts/atlas-work-management/commit/72b79ab16c76e440dac65cf01713a3697b742ec0))
* adicionar configuração do Caddy para gerenciamento de proxy reverso ([175cb01](https://github.com/marcos-rts/atlas-work-management/commit/175cb01989845c7cc53dc7acfc4ef7efd273f915))
* adicionar configuração do PM2 para gerenciamento de aplicações Atlas ([09f1ef6](https://github.com/marcos-rts/atlas-work-management/commit/09f1ef65fe7a5b45438c15b86b7a8da7de038115))
* adicionar confirmação de ação para exclusão em várias páginas ([24c3876](https://github.com/marcos-rts/atlas-work-management/commit/24c38760fb2fa85243bdd56b83cee5121aa6beae))
* adicionar ícones para Diário pessoal e GitHub no menu de navegação ([b9e87d3](https://github.com/marcos-rts/atlas-work-management/commit/b9e87d3922e48abeecaf6c3c35d50d821a4f5766))
* adicionar integração com notas pessoais e conexão com GitHub ([c69e66e](https://github.com/marcos-rts/atlas-work-management/commit/c69e66eaa3d6eb2bfe5aa5071cae246c0dacb2bd))
* adicionar plugin Nitro ao arquivo de configuração do Vite ([c57f04d](https://github.com/marcos-rts/atlas-work-management/commit/c57f04d1493e50c24a50ea7a545c1cebf57ab046))
* adicionar rotas para gerenciamento de notas pessoais e integração com GitHub ([db2f495](https://github.com/marcos-rts/atlas-work-management/commit/db2f495521ce3b9d5713290c1f7c38f7ff0439b2))
* adicionar rotas para o diário e integração com GitHub ([fcd52d9](https://github.com/marcos-rts/atlas-work-management/commit/fcd52d9a1e23dacce3e8c80a6050ffd4daadfbea))
* adicionar scripts de desenvolvimento e inicialização ao package.json ([766fc0f](https://github.com/marcos-rts/atlas-work-management/commit/766fc0fc31d997cc36dea6b9688aa5d448064049))
* adicionar suporte a variáveis de ambiente do GitHub na configuração ([93e5475](https://github.com/marcos-rts/atlas-work-management/commit/93e547570750cee444b8e320ee74fcce6cc09e34))
* adicionar tabelas para gerenciamento de notas pessoais e conexões do GitHub ([fd2a11a](https://github.com/marcos-rts/atlas-work-management/commit/fd2a11aaafe0b5d25d9bea4cc33ae4b293f845bf))
* **api:** adicionar campo schemaReady na resposta da configuração do banco de dados ([f47e98f](https://github.com/marcos-rts/atlas-work-management/commit/f47e98ff021dbd475a3794911df92707847efe60))
* **api:** adicionar função getAllPages para paginar resultados de requisições ([88221d6](https://github.com/marcos-rts/atlas-work-management/commit/88221d6d4b98661b079957f7248a094bdadcf963))
* aprimorar o conteúdo do diálogo com layout flexível e rolagem ([afeddc5](https://github.com/marcos-rts/atlas-work-management/commit/afeddc5a4b3c046874ee043dd2a5ec21f7f5207c))
* atualizar nome do projeto para atlas-work-management e adicionar scripts de versionamento ([0b40368](https://github.com/marcos-rts/atlas-work-management/commit/0b4036869af78c31f805f97b10527e43c69fb249))
* atualizar README.md para refletir mudanças na descrição e funcionalidades do Atlas ([b92d2c4](https://github.com/marcos-rts/atlas-work-management/commit/b92d2c49d0dbac3d3dddf6eb105cb7df8eb12e2c))
* atualizar rótulos de status de atividade para português ([6582eef](https://github.com/marcos-rts/atlas-work-management/commit/6582eefde97ecccdaa6cdaf879616d19d6723aca))
* **audit:** atualizar relatórios de auditoria e inventário de arquivos ([298177d](https://github.com/marcos-rts/atlas-work-management/commit/298177d5fc804c7614773ec8df5d426bdaaa70ab))
* **auth:** adicionar fluxo de criação de administrador inicial e aprimorar validações de formulário ([d0e227f](https://github.com/marcos-rts/atlas-work-management/commit/d0e227fb6365e6ec7b9f2f96302619e9649325d2))
* **auth:** adicionar funções para gerenciamento de usuários e configuração de email ([fd726d3](https://github.com/marcos-rts/atlas-work-management/commit/fd726d36c3994b17ddae40de2dcb8b7eba63a2bb))
* **auth:** aprimorar middleware de autenticação com verificação de status de usuário e roles ([a187cc8](https://github.com/marcos-rts/atlas-work-management/commit/a187cc87e2d3ae40b882dcff26d3de8e771b1fbf))
* **auth:** atualizar senhas de teste e aprimorar fluxo de redefinição de senha ([7870ee2](https://github.com/marcos-rts/atlas-work-management/commit/7870ee2818eea975283a4927902bb1a4d78473a1))
* **auth:** implementar envio de e-mail para redefinição de senha e atualizar esquemas de validação ([41250d1](https://github.com/marcos-rts/atlas-work-management/commit/41250d14647b66c4c338989548fc20cd502b177e))
* **config:** adicionar configuração engine-strict ao .npmrc ([273a244](https://github.com/marcos-rts/atlas-work-management/commit/273a244d0db1fa706b82fced3fe58e0324a3f4bf))
* **config:** adicionar novas variáveis de ambiente e função para salvar configurações privadas ([85a85c7](https://github.com/marcos-rts/atlas-work-management/commit/85a85c708a046a05bc0d24d555cc544cab9fa8af))
* **csrf:** adicionar proteção CSRF ao aplicativo ([042a070](https://github.com/marcos-rts/atlas-work-management/commit/042a0707ea858107ae31d7e7feb93386586bfebb))
* **csrf:** implementar proteção CSRF com verificação de origem e tokens ([dcf5e20](https://github.com/marcos-rts/atlas-work-management/commit/dcf5e203dc65b88aca07af9fbf9b62db6c7a0b73))
* **database:** implementar inicialização e migrações do esquema de banco de dados ([a3bd060](https://github.com/marcos-rts/atlas-work-management/commit/a3bd0604fbb12c2d245de693b03ef250f4f7984c))
* **db:** adicionar campos de tags e compartilhamento em ProjectRow e ActivityRow ([c048d1e](https://github.com/marcos-rts/atlas-work-management/commit/c048d1e94bc930669bf5121e970323ad1220ba0d))
* **db:** adicionar função para configurar a URL do banco de dados ([a6811ff](https://github.com/marcos-rts/atlas-work-management/commit/a6811ffc287c9ba7a8914ef9c472ae9951a15997))
* **docs:** adicionar documentação sobre arquitetura e autenticação da API ([108badf](https://github.com/marcos-rts/atlas-work-management/commit/108badfc863d4a97f03ea2bebf2fbf3cad0d4333))
* **env:** adicionar configuração de ambiente e carregamento de variáveis do arquivo de configuração ([daff3cc](https://github.com/marcos-rts/atlas-work-management/commit/daff3ccb9339dbf3bc612c47be2c483e5518834b))
* **error-handler:** aprimorar tratamento de erros com suporte a IDs de requisição ([5727a6c](https://github.com/marcos-rts/atlas-work-management/commit/5727a6c30e540401c4d4eb9badf2164713d1ac2c))
* **install:** adicionar página de instalação inicial e lógica de configuração do banco de dados ([9d9b42a](https://github.com/marcos-rts/atlas-work-management/commit/9d9b42a51cfbd13c3b6197ba0b53967d6b42b6bd))
* **install:** atualizar instruções para criação da primeira conta de administrador ([eedc1dc](https://github.com/marcos-rts/atlas-work-management/commit/eedc1dc8e5875f75403ea0bbdd924f65c94a892a))
* **install:** atualizar mensagens de feedback e rótulos na página de instalação do banco de dados ([7a274e7](https://github.com/marcos-rts/atlas-work-management/commit/7a274e7456321ce664fa7ff22de347b2be163271))
* **migrations:** adicionar coluna is_active à tabela users ([95ebb3a](https://github.com/marcos-rts/atlas-work-management/commit/95ebb3a625647a104db6b3d9c997deec1b9a37f2))
* **migrations:** adicionar suporte a nomes de migrações legadas para evitar conflitos ([55f6ef9](https://github.com/marcos-rts/atlas-work-management/commit/55f6ef924ad80273db552e5c1f5f77b73b3b6d0d))
* **migrations:** adicionar tabelas de metas e categorias de atividades ([c3e3c03](https://github.com/marcos-rts/atlas-work-management/commit/c3e3c0372a71f4145f8e8256933457a5929c7bfe))
* **nav:** adicionar controle de acesso baseado em funções para itens de navegação ([2f14438](https://github.com/marcos-rts/atlas-work-management/commit/2f14438dad50b1dc6fdfd09962c69d4108133cbc))
* **nvm:** adicionar arquivo .nvmrc com versão 24.24.0 ([1ed6288](https://github.com/marcos-rts/atlas-work-management/commit/1ed6288110141a4cb0b091b55b80ec87b965e0a2))
* **package:** adicionar configurações de engines, scripts de typecheck ([57ccf50](https://github.com/marcos-rts/atlas-work-management/commit/57ccf50baf378c4c79d2fd0b941ee4e91919dbed))
* **permissions:** adicionar controle de acesso baseado em permissões para atividades e projetos ([53dde5f](https://github.com/marcos-rts/atlas-work-management/commit/53dde5ffba82bb3da4a8cc0c53a1268ed0c72b3e))
* permitir personalização do rótulo e intenção do botão de confirmação no diálogo ([d47820f](https://github.com/marcos-rts/atlas-work-management/commit/d47820f7bdf50dc9500892fed3b5b6842015376f))
* **projects:** atualizar tipos de dados para uso de ProjectInput no formulário de projetos ([700611b](https://github.com/marcos-rts/atlas-work-management/commit/700611b4cbc47bc56388e32910c2706f92ba6753))
* **rate-limit:** implementar middleware de limitação de requisições ([33abb51](https://github.com/marcos-rts/atlas-work-management/commit/33abb5138ea317c0384aa4f6de07e4eda25c0903))
* redirecionar usuários autenticados para a página de atividades ([fe40a3b](https://github.com/marcos-rts/atlas-work-management/commit/fe40a3bcd8633c9a726444f6bd5d52cab6bef0b4))
* **reset-password:** atualizar validações de senha para mínimo de 12 caracteres ([15fc07a](https://github.com/marcos-rts/atlas-work-management/commit/15fc07aa5d842566e52b862398fe789411e03814))
* **routes:** adicionar rota de instalação ao sistema de rotas ([e3131d4](https://github.com/marcos-rts/atlas-work-management/commit/e3131d4157ee4bb4c7e13bdf7bb83d84406b6b9b))
* **routes:** aprimorar controle de acesso e gerenciamento de atividades ([5bfcaab](https://github.com/marcos-rts/atlas-work-management/commit/5bfcaab40dea6bd77c591292d5aa35a1ed924b85))
* **setup:** adicionar funções para obter status de configuração ([3dbbc02](https://github.com/marcos-rts/atlas-work-management/commit/3dbbc0263b0c555edac8413938e4c6422420e15b))
* **setup:** adicionar lógica para obter e exibir token de instalação na primeira execução ([be5d1c9](https://github.com/marcos-rts/atlas-work-management/commit/be5d1c90e7ccde5657485e7439bd31a3b71c01dd))
* **setup:** adicionar rota de configuração inicial para o banco de dados ([3aa1df2](https://github.com/marcos-rts/atlas-work-management/commit/3aa1df2503c546ae0e9940197180976d5d8bf13e))
* **startup:** integrar migrações de banco de dados na inicialização do aplicativo ([ba2f83c](https://github.com/marcos-rts/atlas-work-management/commit/ba2f83c8d79944bf99244778f37fe46002623767))
* **tests:** adicionar testes para criação e deleção de subprojetos ([99ca103](https://github.com/marcos-rts/atlas-work-management/commit/99ca103cb315de147121f41928826038df106bdf))
* **tests:** configurar ambiente de teste para os testes de integração ([6349cd3](https://github.com/marcos-rts/atlas-work-management/commit/6349cd3807ebf8f10c71fe18e0ecd06537269e14))
* **ui:** aprimorar estilos de botão, cartão e input para melhor acessibilidade ([0bc94a4](https://github.com/marcos-rts/atlas-work-management/commit/0bc94a47beee721d3af134503baeacd9bd87728a))
* **ui:** atualizar estilos e estrutura da página de autenticação e do landing page ([cc75ec4](https://github.com/marcos-rts/atlas-work-management/commit/cc75ec40fef8ee7a2420f4d648ced015111e658b))
* **ui:** atualizar estilos e textos no dashboard e na página de projetos ([200805b](https://github.com/marcos-rts/atlas-work-management/commit/200805b3d8ae24ef1fcc884acc6fe39352b3ab0f))
* **ui:** atualizar fontes e cores para melhorar a estética e a legibilidade ([a06724d](https://github.com/marcos-rts/atlas-work-management/commit/a06724deef9c1d8942e968593842359c798ac5e3))
* **ui:** refatorar layout do aplicativo com melhorias na navegação e responsividade ([d4f1a00](https://github.com/marcos-rts/atlas-work-management/commit/d4f1a00ef9ebf2eba36c9cbd908e0be98b356228))
* **user-management:** adicionar suporte para controle de atividade e gerenciamento de usuários ([870b793](https://github.com/marcos-rts/atlas-work-management/commit/870b7938c75bcc99c1a87cbb260f2860ecffa890))
* **users:** adicionar rota para gestão de usuários autenticados ([d13dc22](https://github.com/marcos-rts/atlas-work-management/commit/d13dc228c0c47fc0b33e78ac2eb3aab46fa60b46))
* **users:** implementar gestão de usuários com criação, edição e configuração de e-mail ([af8c4a5](https://github.com/marcos-rts/atlas-work-management/commit/af8c4a5fa6a398f1ef6aa10d14175cfc4c5849d3))


### Documentação

* adicionar documentação para configuração da GitHub App ([ee53944](https://github.com/marcos-rts/atlas-work-management/commit/ee53944cc6fdf923b78105ba3674c09494246ae2))
* adicionar documentação para o deploy de produção utilizando Docker Compose ([0d8ca63](https://github.com/marcos-rts/atlas-work-management/commit/0d8ca63c6349a828d4e99cd188e44c24108625cc))
* adicionar imagem do dashboard à documentação ([968a770](https://github.com/marcos-rts/atlas-work-management/commit/968a770188e6680b460a976005fa6951102f66f1))
* atualizar descrição e estrutura do README para maior clareza e precisão ([86c40a2](https://github.com/marcos-rts/atlas-work-management/commit/86c40a2966ed4d3235a13cd2a3551783fbd6f0ab))
* atualizar documentação de deploy e versionamento semântico ([a2cea00](https://github.com/marcos-rts/atlas-work-management/commit/a2cea00477d949be3685cfa07c3c9179f67810c9))
* atualizar instruções de operação e deploy no README.md ([e378455](https://github.com/marcos-rts/atlas-work-management/commit/e378455acf5321e0ab9fee4b6b49ea7d27f21b52))
* **audit:** adicionar relatório de auditoria técnica e inventário de arquivos ([ef44d94](https://github.com/marcos-rts/atlas-work-management/commit/ef44d9403bf363e1e25142b18a0cb34d53823df4))
* **audit:** atualizar relatórios de auditoria com recomendações e estado da branch develop ([68b85e0](https://github.com/marcos-rts/atlas-work-management/commit/68b85e08bf14712e1858a521a930e1f8f11f9b6b))
* **auth:** aprimorar documentação sobre autenticação e permissões de usuários ([3cb3225](https://github.com/marcos-rts/atlas-work-management/commit/3cb3225858fde7604150e9576930a615baefdc44))
* **auth:** reativar autenticação com Google no backend Express ([0a9c904](https://github.com/marcos-rts/atlas-work-management/commit/0a9c904853e8ba93f081d18bcc771c043bcdfe5f))
* **release:** corrigir comandos de execução no guia de versionamento ([ac89762](https://github.com/marcos-rts/atlas-work-management/commit/ac89762cda6200a69eca98e177e365c8d35c1aec))

### [0.2.3](https://github.com/marcos-rts/Atlas-RTS_LW/compare/v0.2.2...v0.2.3) (2026-07-27)


### Documentação

* **atividades:** adicionar filtros e organização na listagem de atividades [#5](https://github.com/marcos-rts/Atlas-RTS_LW/issues/5) ([3e68c93](https://github.com/marcos-rts/Atlas-RTS_LW/commit/3e68c9313b7d1ec3f8dc2ed7b8db7e9a87696ee8))


### Funcionalidades

* **activities:** adicionar filtros e organização na listagem de atividades [#5](https://github.com/marcos-rts/Atlas-RTS_LW/issues/5) ([d8f5bf7](https://github.com/marcos-rts/Atlas-RTS_LW/commit/d8f5bf7b1e7b1372b79beedfc65a32cc7f143f68))
* **activities:** adicionar filtros na listagem de atividades [#5](https://github.com/marcos-rts/Atlas-RTS_LW/issues/5) ([cd89794](https://github.com/marcos-rts/Atlas-RTS_LW/commit/cd89794034bd75625a9e7c739864fc6baf587312))
* adicionar autenticação e informações do usuário nas rotas ([610b112](https://github.com/marcos-rts/Atlas-RTS_LW/commit/610b1127b45152fea37d0249af23a9ec29dceada))
* adicionar suporte a compartilhamento e tags em atividades e projetos ([bcc1dea](https://github.com/marcos-rts/Atlas-RTS_LW/commit/bcc1dea5ea2892ba8ce68e58a4e19468e069d13e))
* adicionar suporte a tags e compartilhamento em projetos e atividades ([00fcf02](https://github.com/marcos-rts/Atlas-RTS_LW/commit/00fcf0202329c853455c260755aa61d596fe8b58))
* **migrations:** adicionar colunas de tags e compartilhamento nas tabelas de projetos e atividades ([0c61da5](https://github.com/marcos-rts/Atlas-RTS_LW/commit/0c61da54b3d35f7de5f9bde5926a05c833758702))
* **schemas:** adicionar campos de filtro de datas na consulta de atividades [#5](https://github.com/marcos-rts/Atlas-RTS_LW/issues/5) ([bd370b2](https://github.com/marcos-rts/Atlas-RTS_LW/commit/bd370b220af63a350264a73debaa91d23ffe33ab))
* **users:** adicionar função para listar usuários com filtros de pesquisa ([91c1735](https://github.com/marcos-rts/Atlas-RTS_LW/commit/91c1735279a6f44b74ac18a475cebc2843abbcf3))
* **users:** adicionar função para listar usuários e atualizar tipos de projeto ([b7dbce2](https://github.com/marcos-rts/Atlas-RTS_LW/commit/b7dbce258953afc5ee84d9cd1aad7a3027243436))

### [0.2.2](https://github.com/marcos-rts/Atlas-RTS_LW/compare/v0.2.1...v0.2.2) (2026-07-21)


### Documentação

* **catalogs:** adicionar CRUD para categorias e tipos de atividades [#4](https://github.com/marcos-rts/Atlas-RTS_LW/issues/4) ([3c336fc](https://github.com/marcos-rts/Atlas-RTS_LW/commit/3c336fcff1bc5a7f44de0b459699dfe475d474df))


### Funcionalidades

* **activities:** integrar categorias e tipos no formulário de atividades [#4](https://github.com/marcos-rts/Atlas-RTS_LW/issues/4) ([c547cfa](https://github.com/marcos-rts/Atlas-RTS_LW/commit/c547cfa7bf9a719f0c56f4febfad0dfc7be1377b))
* **catalogs:** adicionar ícone de categorias e tipos no menu de navegação [#4](https://github.com/marcos-rts/Atlas-RTS_LW/issues/4) ([1676a3c](https://github.com/marcos-rts/Atlas-RTS_LW/commit/1676a3cb004469815ee3e21baa90e3ae8c679beb))
* **catalogs:** adicionar rota autenticada para gerenciamento de categorias [#4](https://github.com/marcos-rts/Atlas-RTS_LW/issues/4) ([9a144a7](https://github.com/marcos-rts/Atlas-RTS_LW/commit/9a144a731be20b89bb93fb3dbacb2184d361033a))
* **catalogs:** implementar API para gerenciamento de categorias e tipos [#4](https://github.com/marcos-rts/Atlas-RTS_LW/issues/4) ([973e808](https://github.com/marcos-rts/Atlas-RTS_LW/commit/973e80810c3ca48854bd14710885f1b7de2805ec))
* **catalogs:** implementar CRUD para categorias e tipos de atividades [#4](https://github.com/marcos-rts/Atlas-RTS_LW/issues/4) ([67518bb](https://github.com/marcos-rts/Atlas-RTS_LW/commit/67518bb12d15afab084bdabd970c8a121235d562))
* **catalogs:** implementar página de gerenciamento de categorias e tipos [#4](https://github.com/marcos-rts/Atlas-RTS_LW/issues/4) ([66feb50](https://github.com/marcos-rts/Atlas-RTS_LW/commit/66feb50a290ee65a18ffdf1167e99aacc5dae50d))
* **migrations:** criar tabelas de categorias e tipos de atividades [#4](https://github.com/marcos-rts/Atlas-RTS_LW/issues/4) ([3a34d0e](https://github.com/marcos-rts/Atlas-RTS_LW/commit/3a34d0eff95a6ddd2d7378ff7752d83aa07d82ae))


### Manutenção

* **merge:** merge branchs ([dbbc680](https://github.com/marcos-rts/Atlas-RTS_LW/commit/dbbc68049eb4b13d728701560949344dd603da76)), closes [feature/#4](https://github.com/feature/Atlas-RTS_LW/issues/4) [#4](https://github.com/marcos-rts/Atlas-RTS_LW/issues/4)

### [0.2.1](https://github.com/marcos-rts/Atlas-RTS_LW/compare/v0.2.0...v0.2.1) (2026-07-21)


### Documentação

* **goals:** adicionar documentação para controle de metas e endpoints da API [#6](https://github.com/marcos-rts/Atlas-RTS_LW/issues/6) ([f2175e3](https://github.com/marcos-rts/Atlas-RTS_LW/commit/f2175e3a0dfcaca40b63585cc48f7d649ebd3a6e))


### Funcionalidades

* **app-layout:** adicionar ícone de metas ao menu de navegação [#6](https://github.com/marcos-rts/Atlas-RTS_LW/issues/6) ([71390a6](https://github.com/marcos-rts/Atlas-RTS_LW/commit/71390a68db37c8cb22582a1e3be32473e26359db))
* **database:** criar tabela de metas com campos e restrições necessárias [#6](https://github.com/marcos-rts/Atlas-RTS_LW/issues/6) ([caa2c8e](https://github.com/marcos-rts/Atlas-RTS_LW/commit/caa2c8ed662ab4ba56fb8f2fd07afbc96f762f4b))
* **goals:** adicionar funções e tipos para gerenciamento de metas [#6](https://github.com/marcos-rts/Atlas-RTS_LW/issues/6) ([b132e41](https://github.com/marcos-rts/Atlas-RTS_LW/commit/b132e41c3ec7169c573090ed9cd948f91ecebff4))
* **goals:** adicionar rota para gerenciamento de metas [#6](https://github.com/marcos-rts/Atlas-RTS_LW/issues/6) ([dee0dad](https://github.com/marcos-rts/Atlas-RTS_LW/commit/dee0dad7be16657096501bc9cf577117bfabdb35))
* **goals:** adicionar rotas para gerenciamento de metas [#6](https://github.com/marcos-rts/Atlas-RTS_LW/issues/6) ([409c61c](https://github.com/marcos-rts/Atlas-RTS_LW/commit/409c61c1a83f3b64be0a36ed0564abe6598b041e))
* **goals:** implementar esquema e funções para gerenciamento de metas [#6](https://github.com/marcos-rts/Atlas-RTS_LW/issues/6) ([2bb728a](https://github.com/marcos-rts/Atlas-RTS_LW/commit/2bb728a683b4cc509b2dc8b203307ff4132be14b))
* **goals:** implementar página de gerenciamento de metas  [#6](https://github.com/marcos-rts/Atlas-RTS_LW/issues/6) ([c0808d2](https://github.com/marcos-rts/Atlas-RTS_LW/commit/c0808d2c6e881ecd7ae8ac902d5a5b03775002fb))


### Manutenção

* **merge:** merge branch ([d3bf950](https://github.com/marcos-rts/Atlas-RTS_LW/commit/d3bf9502173714d9ceee94548e6b699f29a0f655)), closes [feature/#6](https://github.com/feature/Atlas-RTS_LW/issues/6)

## [0.2.0](https://github.com/marcos-rts/Atlas-RTS_LW/compare/v0.1.3...v0.2.0) (2026-07-21)


### ⚠ BREAKING CHANGES

* **readme:** adicionar instruções para execução de testes de integração no README

### Correções

* **env:** adicionar verificação de ambiente antes de carregar variáveis do dotenv [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([8e2652f](https://github.com/marcos-rts/Atlas-RTS_LW/commit/8e2652fca09ab05377e6a3a956c580a4c190d0eb))


### Documentação

* **docs:** adicionar documentação para fechamento da versão 1.0 [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([8fce4f7](https://github.com/marcos-rts/Atlas-RTS_LW/commit/8fce4f77b8d1fb840c6f8d10a7e90afcf17c5189))
* **issues:** adicionar documentação para fechamento da versão ([24f6334](https://github.com/marcos-rts/Atlas-RTS_LW/commit/24f6334ec32a81cbf127a07459d739efac81c96c))
* **issues:** adicionar documentação para fluxo de reset de senha e testes de integração [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([4612d1b](https://github.com/marcos-rts/Atlas-RTS_LW/commit/4612d1b3f6e5b8bc63df9fea9ce1d644af9d6e5f))
* **readme:** adicionar instruções para execução de testes de integração no README ([7ed9a5e](https://github.com/marcos-rts/Atlas-RTS_LW/commit/7ed9a5e92644cfe3342186775bc845b7530d7849))
* **readme:** atualizar README para remover referência à recuperação de senha no backlog [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([f2bae44](https://github.com/marcos-rts/Atlas-RTS_LW/commit/f2bae44f1d5e065aaef46a2459182e992aa8b5c0))


### Funcionalidades

* **activities:** adicionar endpoints para comentários e eventos de atividades [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([a384139](https://github.com/marcos-rts/Atlas-RTS_LW/commit/a384139138d8d60c3248f224c6bd6e0344c2eb50))
* **api:** adicionar tipos e funções para atenção operacional [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([92f3fc8](https://github.com/marcos-rts/Atlas-RTS_LW/commit/92f3fc821ee5a5879b299483419b7d23dad56512))
* **auth:** adicionar funções para solicitação e confirmação de redefinição de senha [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([5b2d884](https://github.com/marcos-rts/Atlas-RTS_LW/commit/5b2d88409b03571fc8431d3a558d07264249eebb))
* **auth:** adicionar suporte para redefinição de senha com novos schemas e funções [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([74a6891](https://github.com/marcos-rts/Atlas-RTS_LW/commit/74a68910df7cc2f8e8d48f8db281521c544cb185))
* **auth:** implementar fluxo de recuperação e redefinição de senha [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([3b2b40c](https://github.com/marcos-rts/Atlas-RTS_LW/commit/3b2b40c5e4eab89310eb3de49a1c3c8b0b70e15c))
* **auth:** implementar fluxo de redefinição de senha com solicitação e confirmação [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([795bdc9](https://github.com/marcos-rts/Atlas-RTS_LW/commit/795bdc97dc2d189288c5d91de0751484a4e8d38a))
* **dashboard:** adicionar visualização da fila de atenção operacional e métricas relacionadas [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([17d925f](https://github.com/marcos-rts/Atlas-RTS_LW/commit/17d925f1d71ff8c0ba9836db6c926006f0b0fe01))
* **database:** adicionar suporte para redefinição de senha com gerenciamento de tokens [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([aa40099](https://github.com/marcos-rts/Atlas-RTS_LW/commit/aa400992cf9c62120ed98ef1c9ee748094882b48))
* **db:** adicionar suporte para comentários e eventos de atividade no pool de memória [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([8e212f4](https://github.com/marcos-rts/Atlas-RTS_LW/commit/8e212f42fb953620d002d78c965f6625cd6d88af))
* **db:** criar tabela activity_events para registrar eventos de atividade ([bf8a5e9](https://github.com/marcos-rts/Atlas-RTS_LW/commit/bf8a5e97c74f1d9be2e39aa82f525dc5a497b112))
* **pool:** adicionar suporte a sobreposição de pool de conexão [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([dd6d523](https://github.com/marcos-rts/Atlas-RTS_LW/commit/dd6d523d5c81792acfea21db92b7e8704608b1c9))
* **repository:** atualizar funções de projeto e solicitante  [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([7160599](https://github.com/marcos-rts/Atlas-RTS_LW/commit/716059901ce6df8cbf0b3c3bdeafea207c5bb9f8))
* **schemas:** adicionar schema e tipo para comentários de atividade [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([8e94f30](https://github.com/marcos-rts/Atlas-RTS_LW/commit/8e94f3031eeaed3d107b2d00755f82df9a2deaa6))
* **tests:** adicionar implementação de pool de conexão em memória [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([8395e0c](https://github.com/marcos-rts/Atlas-RTS_LW/commit/8395e0cbc55a92558ba8316894fedf480e15fb82))
* **tests:** adicionar scripts para execução de testes de integração [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([1e4e371](https://github.com/marcos-rts/Atlas-RTS_LW/commit/1e4e3713541e6aa0436c17ae734cddae2154b84c))
* **tests:** adicionar teste de integração para atenção operacional, comentários e histórico [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([bdff6e5](https://github.com/marcos-rts/Atlas-RTS_LW/commit/bdff6e5ebaead8061b19945eb491a54b57936b3c))
* **tests:** adicionar teste para fluxo de solicitação e confirmação de redefinição de senha [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([05875d3](https://github.com/marcos-rts/Atlas-RTS_LW/commit/05875d3312bc3d9ae4744ecd5f92ffc9d2c43447))
* **tests:** adicionar testes de integração para autenticação e CRUD de projetos e solicitantes [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3) ([6b537c4](https://github.com/marcos-rts/Atlas-RTS_LW/commit/6b537c46c652ee6b1b5cd43cade8f0c2b06c585f))


### Manutenção

* **core:** merge branch ([b2666b8](https://github.com/marcos-rts/Atlas-RTS_LW/commit/b2666b837b69fdfa70031263e060abe70d270df0)), closes [feat/#3](https://github.com/feat/Atlas-RTS_LW/issues/3) [#3](https://github.com/marcos-rts/Atlas-RTS_LW/issues/3)

### [0.1.3](https://github.com/marcos-rts/Atlas-RTS_LW/compare/v0.1.2...v0.1.3) (2026-06-23)


### Documentação

* **backend:** adicionar seção sobre contrato GitHub na documentação da API [#1](https://github.com/marcos-rts/Atlas-RTS_LW/issues/1) ([759c93d](https://github.com/marcos-rts/Atlas-RTS_LW/commit/759c93dfb14b8f8c269d7cc80ae80e1639166301))
* **issues:** adicionar documentação ([7b88065](https://github.com/marcos-rts/Atlas-RTS_LW/commit/7b880650cc803bada2b42a0ebf7f7fcd21c82629)), closes [#1](https://github.com/marcos-rts/Atlas-RTS_LW/issues/1)
* **migration:** document conclusão da entrega ([29b662e](https://github.com/marcos-rts/Atlas-RTS_LW/commit/29b662e51458983ce80fc7fd5384e4313e1e7813)), closes [#1](https://github.com/marcos-rts/Atlas-RTS_LW/issues/1)


### Funcionalidades

* **database:** adicionar campos para integração com GitHub em projetos e atividades [#1](https://github.com/marcos-rts/Atlas-RTS_LW/issues/1) ([483536f](https://github.com/marcos-rts/Atlas-RTS_LW/commit/483536fecfc35e011431673aa6730439384d8851))
* **github:** adicionar campos de integração com GitHub em Project e Activity [#1](https://github.com/marcos-rts/Atlas-RTS_LW/issues/1) ([4425bca](https://github.com/marcos-rts/Atlas-RTS_LW/commit/4425bcab76d340bfae3d75e130285c49d0275722))
* **github:** adicionar suporte a colaboradores do GitHub em projetos e atividades [#1](https://github.com/marcos-rts/Atlas-RTS_LW/issues/1) ([c7cfeab](https://github.com/marcos-rts/Atlas-RTS_LW/commit/c7cfeab9e6f40052f83c9cde09b054049e7fd047))
* **github:** adicionar suporte a repositórios e colaboradores do GitHub em projetos e atividades [#1](https://github.com/marcos-rts/Atlas-RTS_LW/issues/1) ([69770ca](https://github.com/marcos-rts/Atlas-RTS_LW/commit/69770ca76810da662de1af53aba369dc808df250))
* **scripts:** renomear scripts de frontend no package.json [#1](https://github.com/marcos-rts/Atlas-RTS_LW/issues/1) ([2f8ebc5](https://github.com/marcos-rts/Atlas-RTS_LW/commit/2f8ebc5bd4e93b4d8ecb4944c9d8d60ad9ad1c45))


### Manutenção

* **env:** remover arquivo .env desnecessário ([2de0df5](https://github.com/marcos-rts/Atlas-RTS_LW/commit/2de0df5deaae46c5aee70a41de6c759c441b3865))
* merge branch ([17727bb](https://github.com/marcos-rts/Atlas-RTS_LW/commit/17727bbf8a222efd74a627008b367a498fb3e3c0)), closes [feat/#1](https://github.com/feat/Atlas-RTS_LW/issues/1) [#1](https://github.com/marcos-rts/Atlas-RTS_LW/issues/1)

### [0.1.2](https://github.com/marcos-rts/RTS-LineWork/compare/v0.1.1...v0.1.2) (2026-06-23)


### Funcionalidades

* adicionar arquivo CODEOWNERS para definir ownership do repositório ([feb675f](https://github.com/marcos-rts/RTS-LineWork/commit/feb675ff82b8c79cac51a4c90b4be73c57df23d7))
* adicionar arquivos de labels e milestones para organização do repositório ([ce4b2a0](https://github.com/marcos-rts/RTS-LineWork/commit/ce4b2a03d044bc4859f9bba566971513be89141c))
* adicionar template de pull request para padronização das contribuições ([7137b27](https://github.com/marcos-rts/RTS-LineWork/commit/7137b27d83e8b0b46ad72d2d0a55f22eadbe0a34))
* **auth:** adicionar fluxo de login com Google no backend Express ([85bc18b](https://github.com/marcos-rts/RTS-LineWork/commit/85bc18bdd579750c21bc827f7c423b85332366e8))
* **docs:** adicionar documentação sobre GitHub Issues e regras de contribuição ([76b1319](https://github.com/marcos-rts/RTS-LineWork/commit/76b1319c849f6edca6978d6f0e957b6d139c07c8))
* **docs:** adicionar seção sobre Issues e PRs com templates, labels e backlog ([33dce79](https://github.com/marcos-rts/RTS-LineWork/commit/33dce79f83320587f14073bad1eb972e3836bdc5))
* **github:** adicionar templates de issues ([3dab9a1](https://github.com/marcos-rts/RTS-LineWork/commit/3dab9a1f4a037fceba1f355fb3c2c8aa56bb4d4a))

### [0.1.1](https://github.com/marcos-rts/RTS-LineWork/compare/v0.1.0...v0.1.1) (2026-06-23)


### Manutenção

* add standard-version and commit hooks for versioning and commit linting ([7bd57f6](https://github.com/marcos-rts/RTS-LineWork/commit/7bd57f657db898b9fb0f65f5dd7131b126922c22))
* adicionar arquivo de configuração .versionrc.json para gerenciamento de changelog ([d3b5f22](https://github.com/marcos-rts/RTS-LineWork/commit/d3b5f22c24a9d9ae6d9b101293fc95ee76e03a33))
* adicionar configuração padrão para commits ([3891d47](https://github.com/marcos-rts/RTS-LineWork/commit/3891d476fbcce77ee2a5da42c144ba09086ee4c5))
* update package.json with backend scripts and new dependencies ([fb84207](https://github.com/marcos-rts/RTS-LineWork/commit/fb84207382a222810538960317eeab8e40abfd18))


### Funcionalidades

* ***api:** adicionar integração com API ([cea25c8](https://github.com/marcos-rts/RTS-LineWork/commit/cea25c81d7f8476f13abde274b68bcf63df99249))
* adicionar arquivos de configuração .env e tsconfig ([c038733](https://github.com/marcos-rts/RTS-LineWork/commit/c0387339bfbdb29ea06daef8f002a6b2f4b67a7b))
* adicionar configuração de ambiente com validação usando Zod ([96274db](https://github.com/marcos-rts/RTS-LineWork/commit/96274db915a8a417b3bc6c7bd14bcc673433df2b))
* adicionar configuração inicial do servidor com Express ([f7f45d2](https://github.com/marcos-rts/RTS-LineWork/commit/f7f45d2f897598fcf2088486499fb728544d33e8))
* adicionar diretórios e arquivos do backend ao .gitignore ([c849624](https://github.com/marcos-rts/RTS-LineWork/commit/c849624ad5a422f62a20bb3ba19f576483aadb6f))
* adicionar função para obter mensagens de erro ([4870f6f](https://github.com/marcos-rts/RTS-LineWork/commit/4870f6f98f2079dfc79e87cf184e8eb39dcc2815))
* adicionar funções para gerenciamento de conexão com o banco de dados ([c061b63](https://github.com/marcos-rts/RTS-LineWork/commit/c061b63a3e067ce8bf2a3f04a3450828993c5803))
* adicionar implementação de autenticação com JWT e gerenciamento de sessões ([d6ec68f](https://github.com/marcos-rts/RTS-LineWork/commit/d6ec68f5ba432359ef0eb5627acd11fb9e3d88ce))
* adicionar manipuladores de erro e rota não encontrada ([4e230f1](https://github.com/marcos-rts/RTS-LineWork/commit/4e230f14428f7b97f2234733efaf988b27b8d699))
* adicionar middleware de autenticação para validação de sessões ([158969c](https://github.com/marcos-rts/RTS-LineWork/commit/158969c6f93cccdf084aed5a23a3c28e4b0f0b30))
* adicionar repositório e esquemas para gerenciamento de projetos e atividades ([c0e16e5](https://github.com/marcos-rts/RTS-LineWork/commit/c0e16e5c481a908e786fd4c17e0e31ad4c8ee751))
* adicionar rotas de autenticação com registro, login, logout e recuperação de usuário ([5e94a37](https://github.com/marcos-rts/RTS-LineWork/commit/5e94a3779a91c41038994c5bfb312c80e5d30ac0))
* adicionar rotas de saúde e prontidão para verificação do serviço ([608e594](https://github.com/marcos-rts/RTS-LineWork/commit/608e5946d039ed3353ec7c4de282302ed6f71ea8))
* adicionar rotas para gerenciamento de atividades, projetos, solicitantes e dashboard ([2931e5c](https://github.com/marcos-rts/RTS-LineWork/commit/2931e5c4d5edfb42acddd280c2629dc8e5d79984))
* adicionar script de inicialização do banco de dados com tabelas essenciais ([68698b1](https://github.com/marcos-rts/RTS-LineWork/commit/68698b1799e9506e483b666a198b268d476a5db6))
* adicionar variáveis de ambiente para nome do cookie de sessão e TTL do token de acesso ([0085744](https://github.com/marcos-rts/RTS-LineWork/commit/008574420acc2d69bba95058e4e8fa57ce149f8e))
* adicionar variáveis de ambiente para nome do cookie de sessão e TTL do token de acesso ([8ba66e1](https://github.com/marcos-rts/RTS-LineWork/commit/8ba66e1f1bc417b9df847dc4773b64d471bff387))
* **api:** adicionar tipos de entrada para projetos, solicitantes e atividades ([a5375d0](https://github.com/marcos-rts/RTS-LineWork/commit/a5375d076df43c5c2f28c88f5e8ce7563ae78019))
* atualizar configuração do ESLint para incluir diretório backend ([9beda7e](https://github.com/marcos-rts/RTS-LineWork/commit/9beda7ec8f3db0fdf24f2743a7cdd532e85a8930))
* **router:** adicionar suporte para SSR e configuração do roteador ([9bdfdc5](https://github.com/marcos-rts/RTS-LineWork/commit/9bdfdc515d6533675db1e8eca9842bd4205666d3))
* **vite:** adicionar configuração de proxy para a API ([79a14d3](https://github.com/marcos-rts/RTS-LineWork/commit/79a14d332255ac46a83144766daaae983da64b83))


### Refatoração

* **_authenticated:** replace Supabase direct ([397d087](https://github.com/marcos-rts/RTS-LineWork/commit/397d0879b7cc37c81fc6f96df19a0c394c353243))
* **activities:** adicionar função para formatar datas e garantir valores booleanos ([755dbba](https://github.com/marcos-rts/RTS-LineWork/commit/755dbba1db6cbb37582331fd1a56ec16e1327289))
* **api:** ajustar URL base e melhorar tratamento de erros de rede ([5ea2a1b](https://github.com/marcos-rts/RTS-LineWork/commit/5ea2a1bc9d4d5ca1dd90cfa222eb8f8884cbe658))
* atualizar mensagens de toast para refletir o backlog da migração ([b08e5eb](https://github.com/marcos-rts/RTS-LineWork/commit/b08e5ebaca26747eea0f215060c27f018e7fee05))
* **auth:** implementar transações no registro de usuários para garantir integridade de dados ([2e4ed53](https://github.com/marcos-rts/RTS-LineWork/commit/2e4ed538a0efc3fd6938dd306ef887b1c7323138))
* **auth:** substituir lógica de autenticação por chamadas à API e melhorar mensagens de erro ([756a06a](https://github.com/marcos-rts/RTS-LineWork/commit/756a06a24212f87d3254e21ad424516b3a88de0a))
* **auth:** substituir Pool por DbSession nas funções de autenticação ([8d78d04](https://github.com/marcos-rts/RTS-LineWork/commit/8d78d049f080853d244486edd0a57f68a7d2b015))
* **docs:** atualizar README para refletir mudanças na autenticação e backend ([f96a672](https://github.com/marcos-rts/RTS-LineWork/commit/f96a6722340fd99ce24f5040b8e67492e706b5b0))
* **env:** atualizar configuração de variáveis de ambiente e permitir múltiplas origens ([7279865](https://github.com/marcos-rts/RTS-LineWork/commit/727986589b3ed76eff601fb2e465be2064425ff5))
* **env:** atualizar CORS_ORIGIN para permitir múltiplas origens ([2096f61](https://github.com/marcos-rts/RTS-LineWork/commit/2096f61f7f3aa22af2f3e2c898df163b77456f80))
* **env:** comentar variáveis do Supabase para evitar exposição de credenciais ([8abf588](https://github.com/marcos-rts/RTS-LineWork/commit/8abf588a6073cf50df3b1049740a562949b6a3cf))
* **env:** comentar variável VITE_API_BASE_URL para evitar conflitos ([8794b95](https://github.com/marcos-rts/RTS-LineWork/commit/8794b9584ac262d642e44973b8121dc3130f491a))
* remover arquivos de integração do Supabase e Lovable ([75eccf9](https://github.com/marcos-rts/RTS-LineWork/commit/75eccf9fcf2ed95069e445e50a672ad6c0ba06de))
* remover dependências do Supabase e Lovable ([c0ebf4f](https://github.com/marcos-rts/RTS-LineWork/commit/c0ebf4f32cd840a87cbc69750bcd491d6f585153))
* **schemas:** normalizar entradas de data e booleano nos esquemas de projeto e atividade ([e287162](https://github.com/marcos-rts/RTS-LineWork/commit/e28716240806521505267e7eeafb59e1cfd839d6))
* **substituir a função de logout:** - ([dee5669](https://github.com/marcos-rts/RTS-LineWork/commit/dee5669d8a49519764374f49fe28acd38e310bbf))
* substituir lógica de autenticação por consulta com getCurrentUser ([b39ba5f](https://github.com/marcos-rts/RTS-LineWork/commit/b39ba5f4ee9c7c5b0ea26c1d045940a608a268c5))


### Documentação

* adicionar contrato de datas e normalização de valores na API ([48b755d](https://github.com/marcos-rts/RTS-LineWork/commit/48b755d5bd73e29f92de115ff1c35cea280809c5))
* adicionar documentação do scaffold do backend Express ([68bfc8a](https://github.com/marcos-rts/RTS-LineWork/commit/68bfc8a809c00ad674fe3d83dcecf3d960695a7f))
* adicionar documentação para uso do standard-version ([e10f0af](https://github.com/marcos-rts/RTS-LineWork/commit/e10f0af5df4748b18fb1628746af2e01d1b60a9f))
* adicionar documentação sobre a API de domínio no scaffold do backend ([17428e5](https://github.com/marcos-rts/RTS-LineWork/commit/17428e51b44659ed4bf8f9d18655e19490b87c20))
* adicionar documentação sobre o scaffold de autenticação ([2cfa7e9](https://github.com/marcos-rts/RTS-LineWork/commit/2cfa7e98d4779b6096419824f682e251cc696045))
* adicionar informação sobre CRUD REST inicial no plano de migração ([6a478c0](https://github.com/marcos-rts/RTS-LineWork/commit/6a478c00334ad47497e29ebc408c9e105eab76eb))
* adicionar informação sobre scaffold de autenticação JWT no backend ([460a907](https://github.com/marcos-rts/RTS-LineWork/commit/460a907fecce27384842767bb322a8cf519aabf0))
* adicionar plano de migração para Express + MySQL/MariaDB ([e47f043](https://github.com/marcos-rts/RTS-LineWork/commit/e47f04373c703e7da7c94378d35e6823ba7aead4))
* adicionar seção de estado atual no plano de migração para Express e MySQL/MariaDB ([f7131ae](https://github.com/marcos-rts/RTS-LineWork/commit/f7131aed01583932024cbed343dc56b6633371a1))
* adicionar seção sobre API de domínio com CRUD REST e resumo executivo ([865fe93](https://github.com/marcos-rts/RTS-LineWork/commit/865fe936a6a847ffdb22cafe9c2f2cdb9e63ace2))
* adicionar seção sobre commit guiado e migração no README ([c70db20](https://github.com/marcos-rts/RTS-LineWork/commit/c70db20b0f68a37d5b677f05bdda5c8d989edd51))
* adicionar seção sobre o backend Express e instruções de execução ([25c07a8](https://github.com/marcos-rts/RTS-LineWork/commit/25c07a8764147152ed633f56899afec56b79439c))
* atualizar informações sobre autenticação própria e endpoints no README ([70541cd](https://github.com/marcos-rts/RTS-LineWork/commit/70541cd02338c32b9d9c90e295f137ee1d383111))
* atualizar instruções de uso local e detalhes sobre a API ([c9ce239](https://github.com/marcos-rts/RTS-LineWork/commit/c9ce239c1f5b843b0555cebccff370d8840f15d0))
* atualizar o plano de migração com status do front e pendências de OAuth e recuperação de senha ([b2c8e0a](https://github.com/marcos-rts/RTS-LineWork/commit/b2c8e0a06de25d679af3155d9de642b20b9bbf38))
* atualizar README com informações sobre backlog e remoção de legado ([dac9833](https://github.com/marcos-rts/RTS-LineWork/commit/dac9833ebda78f21a2c48e5c97aa489fbb29ad8c))
* **migration:** remover referências ao Supabase e limpar caminho crítico ([3f67f27](https://github.com/marcos-rts/RTS-LineWork/commit/3f67f27841006e21d22e2a092fb25d947c271cdc))

## 0.1.0 (2026-06-18)

## 0.1.0 (2026-06-18)

# Changelog

Todas as mudanças relevantes deste projeto serão registradas aqui.

## [Unreleased]

### Documentação
- Adicionado o plano de migração do Supabase/Lovable para Express + MySQL/MariaDB.
- Adicionada a documentação do fluxo de releases com `standard-version`.
