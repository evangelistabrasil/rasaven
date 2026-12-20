#!/usr/bin/env bash
# manda o codigo pro github e publica o site na cloudflare (so a pasta www)
# como usa: bash publicar.sh "o q mudou"
# na 1a vez cria o repo evangelistabrasil/rasaven e abre o login da cloudflare no navegador
# Made by Evangelista PS
set -euo pipefail
cd "$(dirname "$0")"
REPO="evangelistabrasil/rasaven"
MSG="${1:-Atualização do site}"

[ -d .git ] || git init -q -b main
git add -A
git diff --cached --quiet || git commit -qm "$MSG"
if ! git remote get-url origin >/dev/null 2>&1; then
  echo "→ criando o repositório $REPO"
  gh repo create "$REPO" --public --source=. --remote=origin --push
else
  git pull -q --rebase origin main   # traz o "sinal de vida" que o robô de notícias grava uma vez por mês
  git push -q origin main
fi
echo "✓ código no GitHub: https://github.com/$REPO"

echo "→ publicando na Cloudflare…"
npx -y wrangler@4 whoami >/dev/null 2>&1 || npx -y wrangler@4 login
npx -y wrangler@4 deploy
echo "✓ site no ar. Painel da dona: <endereço acima>/admin.html"
