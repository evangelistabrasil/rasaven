#!/usr/bin/env bash
# Rasaven — liga o site ao Firebase no plano grátis (banco de dados com as fotos e login da dona). Sem cartão.
# Uso:  bash configurar-firebase.sh rasaven-loja email.da.dona@gmail.com
#       bash configurar-firebase.sh --so-regras     (só reenvia as regras do banco de dados)
# Made by Evangelista PS
set -uo pipefail
cd "$(dirname "$0")"

if [ "${1:-}" = "--so-regras" ]; then
  P=$(python3 -c "import json;print(json.load(open('.firebaserc'))['projects']['default'])")
  firebase deploy --only firestore:rules --project "$P" && echo "✓ regras enviadas"
  exit
fi

P="${1:?Informe o ID do projeto, ex.: bash configurar-firebase.sh rasaven-loja email@dona.com}"
EMAIL=$(echo "${2:?Informe o e-mail da dona}" | tr 'A-Z' 'a-z')

command -v firebase >/dev/null || { echo "→ instalando o Firebase CLI…"; npm i -g firebase-tools || exit 1; }
firebase projects:list >/dev/null 2>&1 || firebase login || exit 1

echo "→ projeto $P"
if ! firebase projects:list 2>/dev/null | grep -q " $P "; then
  firebase projects:create "$P" --display-name "Rasaven" || { echo "✗ não consegui criar o projeto (o ID pode já estar em uso por outra pessoa; tente outro, ex.: rasaven-loja-2)"; exit 1; }
fi
printf '{ "projects": { "default": "%s" } }\n' "$P" > .firebaserc

echo "→ banco de dados (Firestore, São Paulo)"
firebase firestore:databases:create "(default)" --location southamerica-east1 --project "$P" 2>&1 | tail -2 || true

echo "→ app web"
APP=$(firebase apps:list WEB --project "$P" 2>/dev/null | grep -oE '1:[0-9]+:web:[0-9a-f]+' | head -1)
if [ -z "$APP" ]; then
  APP=$(firebase apps:create WEB "Rasaven site" --project "$P" 2>&1 | grep -oE '1:[0-9]+:web:[0-9a-f]+' | head -1)
fi
[ -n "$APP" ] || { echo "✗ não consegui criar o app web"; exit 1; }
firebase apps:sdkconfig WEB "$APP" --project "$P" > /tmp/rasaven-sdk.txt 2>&1

echo "→ conta da dona ($EMAIL)"
# lista as contas do projeto só para achar o código fixo (UID) da dona; o arquivo é apagado logo depois
firebase auth:export /tmp/rasaven-contas.json --format=json --project "$P" >/dev/null 2>&1 || true

python3 - "$EMAIL" <<'PY'
import re, sys, json, os
email = sys.argv[1].strip().lower()
t = open("/tmp/rasaven-sdk.txt").read()
def campo(k):
    m = re.search(r'"?%s"?\s*:\s*"([^"]*)"' % k, t)
    return m.group(1) if m else ""
cfg = {k: campo(k) for k in ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"]}
if not cfg["apiKey"]:
    sys.exit("✗ não consegui ler a configuração do app:\n" + t)
uid = ""
try:
    for u in json.load(open("/tmp/rasaven-contas.json")).get("users", []):
        if (u.get("email") or "").lower() == email: uid = u.get("localId", "")
except Exception:
    pass
finally:
    if os.path.exists("/tmp/rasaven-contas.json"): os.remove("/tmp/rasaven-contas.json")
s = open("www/js/config.js").read()
for k, v in cfg.items():
    s = re.sub(r'(%s:\s*)"[^"]*"' % k, r'\g<1>"%s"' % v, s)
s = re.sub(r'\n// e-mail da dona[^\n]*\nexport const EMAIL_DONA = "[^"]*";', "", s)   # versão antiga
if "UID_DONA" not in s:
    s = s.rstrip() + '\n\n// código fixo da conta da dona no Firebase (UID): só ela entra no painel. Não muda quando ela troca o e-mail.\nexport const UID_DONA = "";\n'
if uid:
    s = re.sub(r'(UID_DONA\s*=\s*)"[^"]*"', r'\g<1>"%s"' % uid, s)
open("www/js/config.js", "w").write(s)
if uid:
    r = open("firestore.rules").read()
    r = re.sub(r'(request\.auth\.uid == ")[^"]*(")', r'\g<1>%s\g<2>' % uid, r)
    open("firestore.rules", "w").write(r)
    print("✓ www/js/config.js e regras preenchidos (dona: %s, UID %s…)" % (email, uid[:6]))
else:
    print("⚠ Ainda não existe usuário com o e-mail %s no Firebase." % email)
    print("  Crie em Authentication → Usuários (passo 2 abaixo) e rode este script de novo.")
PY
[ $? -eq 0 ] || exit 1

echo "→ regras do banco de dados"
firebase deploy --only firestore:rules --project "$P" || echo "✗ falhou: confira se o Firestore foi criado no console"
cat <<FIM

══════════════ FALTA FAZER NO CONSOLE (uma vez só) ══════════════
Abra: https://console.firebase.google.com/project/$P

1. Authentication → Começar → Método de login → E-mail/senha → Ativar → Salvar
2. Authentication → Usuários → Adicionar usuário:
     e-mail: $EMAIL   senha: uma provisória (a dona troca depois em "Esqueci a senha")
3. Authentication → Configurações → Domínios autorizados → Adicionar domínio:
     o endereço que o publicar.sh mostrar (rasaven.SEU-SUBDOMINIO.workers.dev)
     e, quando ligarmos, os domínios da loja (.com.br e .com, com e sem www)
4. Authentication → Configurações → Ações do usuário → desmarque "Ativar criação (inscrição)"
   (assim ninguém cria conta; só a dona entra)
FIM
echo "Depois: bash publicar.sh \"Site ligado ao Firebase\""
