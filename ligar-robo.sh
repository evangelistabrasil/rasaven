#!/usr/bin/env bash
# Rasaven — liga o robô de notícias: guarda as duas chaves como SEGREDOS no GitHub e roda a 1ª vez.
# Uso: bash ligar-robo.sh ~/Downloads/rasaven-loja-firebase-adminsdk-xxxx.json
# As chaves nunca entram no código nem no histórico do terminal. Made by Evangelista PS
set -euo pipefail
cd "$(dirname "$0")"
REPO="evangelistabrasil/rasaven"
SA="${1:?Informe o arquivo .json da conta de serviço do Firebase (veja o README)}"
[ -f "$SA" ] || { echo "✗ Arquivo não encontrado: $SA"; exit 1; }
python3 -c "import json,sys; d=json.load(open(sys.argv[1])); assert d.get('type')=='service_account' and d.get('project_id')=='rasaven-loja', 'não é a chave do projeto rasaven-loja'" "$SA" \
  || { echo "✗ Esse arquivo não é a chave da conta de serviço do projeto rasaven-loja"; exit 1; }

echo "→ guardando a chave do Firebase como segredo FIREBASE_SA"
gh secret set FIREBASE_SA -R "$REPO" < "$SA"
shred -u "$SA" 2>/dev/null || rm -f "$SA"
echo "✓ guardada no GitHub e o arquivo foi apagado do computador"

echo "→ agora cole a chave do Gemini (ela não aparece na tela) e aperte Enter:"
gh secret set GEMINI_API_KEY -R "$REPO"
echo "✓ chave do Gemini guardada"

echo "→ rodando o robô pela primeira vez…"
gh workflow run noticias.yml -R "$REPO"
sleep 8
RUN=$(gh run list -R "$REPO" --workflow noticias.yml --limit 1 --json databaseId -q '.[0].databaseId')
gh run watch "$RUN" -R "$REPO" --exit-status && gh run view "$RUN" -R "$REPO" --log | grep -E "✓|✗|→|⏸|⚠|🧹" | sed 's/^.*\t//' || true
echo "✓ Robô ligado. Ele roda sozinho a cada 30 minutos. Veja as notícias em https://rasaven.evangelistaps.workers.dev/#noticias"
