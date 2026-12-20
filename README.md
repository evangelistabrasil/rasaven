# Rasaven — site da loja (perfumes, moda e calçados)

Site da Rasaven com painel para a dona cadastrar produtos e uma IA que trata as fotos no próprio navegador.
Código: GitHub. Site no ar: Cloudflare (pasta `www`). Dados, fotos e login: Firebase no plano grátis (sem cartão). Made by Evangelista PS.

## O que tem

- **Site** (`index.html`): visual do modelo aprovado. Destaques, catálogo com filtro por categoria, busca, detalhe do produto, sacola que fecha o pedido pelo WhatsApp da loja e newsletter.
- **Painel** (`admin.html`): só o e-mail da dona entra. Ela cadastra, edita, oculta e exclui produtos, marca destaques, altera os textos da loja (aviso do topo, WhatsApp, endereço, CNPJ…) e vê a lista da newsletter.
- **IA das fotos** (`www/js/foto-ia.js`): tira o fundo, põe fundo branco/creme/areia/cinza com sombra suave, acerta luz e contraste (sem mudar a cor do produto), enquadra em 1200×1200, dá nitidez e salva em WebP leve. A dona vê o antes e depois e escolhe a tratada ou a original. Roda no navegador: não tem custo por foto. Na primeira vez baixa o modelo (~80 MB), que depois fica guardado.

## Modo demonstração

Enquanto `www/js/config.js` estiver sem `apiKey`, tudo funciona só no navegador (senha do painel: `rasaven`). Bom para testar e mostrar ao cliente.

## Ligar ao Firebase

```bash
bash configurar-firebase.sh rasaven-loja email.da.dona@gmail.com
```
O script cria o projeto, o banco de dados (São Paulo), o app web, preenche `www/js/config.js`, coloca o e-mail da dona nas regras e envia as regras. No fim ele mostra os passos que só dão para fazer no console (ativar login por e-mail/senha, criar a usuária, autorizar os domínios do site e bloquear novas contas).

As fotos ficam no próprio banco de dados: miniatura (480 px) no produto e foto grande (1200 px) em `fotos/{id}`. Assim o Firebase fica no plano grátis, sem Storage e sem cartão.

## Publicar

```bash
bash publicar.sh "o que mudou"
```
Guarda o código no GitHub (`evangelistabrasil/rasaven`) e publica a pasta `www` na Cloudflare, como no Evans Languages. Na primeira vez pede o login da Cloudflare no navegador e mostra o endereço do site (`rasaven.….workers.dev`). Os domínios da loja (.com.br e .com) são ligados depois, na Cloudflare.

## Estrutura

```
www/                            tudo o que vai para o ar
  index.html  admin.html  404.html
  css/  js/  img/
  vendor/firebase/              Firebase (Apache-2.0)
  vendor/remover-fundo/         IA de tirar fundo @imgly/background-removal 1.4.5 (AGPL-3.0, ver LICENSE.md)
firestore.rules                 regras de segurança do banco
wrangler.jsonc                  configuração da Cloudflare
configurar-firebase.sh  publicar.sh
```

Licença da IA de fundo: AGPL-3.0. Como o código do site fica público no GitHub, a exigência de código aberto já é cumprida.
