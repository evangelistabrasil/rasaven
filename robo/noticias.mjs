// Rasaven — robô de notícias (perfumaria árabe, Paris Fashion Week, SPFW).
// Roda no GitHub Actions a cada 30 minutos. Lê os feeds RSS de fontes.json, filtra pelas
// palavras-chave, pede ao Gemini um título e um resumo curto em português e grava no Firestore.
// Guarda só título, resumo, fonte, data e link para a matéria original (nada de texto ou foto copiados).
// Made by Evangelista PS
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { XMLParser } from "fast-xml-parser";

const MODELO = process.env.GEMINI_MODELO || "gemini-3.1-flash-lite";
const MAX_IA_POR_RODADA = +(process.env.MAX_IA || 25);    // respeita o limite do plano grátis do Gemini
const PAUSA_IA_MS = +(process.env.PAUSA_IA_MS || 4500);    // ~13 pedidos por minuto
const DIAS_NOTICIA = 30;                                    // ignora matérias mais velhas que isso
const DIAS_GUARDAR = 120;                                   // apaga do site as notícias mais velhas que isso
const CONFIG = JSON.parse(readFileSync(new URL("./fontes.json", import.meta.url), "utf8"));
export const CATEGORIAS = { perfumaria: "Perfumaria Árabe", paris: "Paris Fashion Week", spfw: "São Paulo Fashion Week" };

// ---------------- ler e entender os feeds ----------------
const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", textNodeName: "#t", cdataPropName: false, trimValues: true });
const texto = v => v == null ? "" : typeof v === "string" ? v : typeof v === "number" ? String(v) : v["#t"] != null ? String(v["#t"]) : Array.isArray(v) ? texto(v[0]) : "";
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };
export const limpar = s => String(s || "")
  .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
  .replace(/\s+/g, " ").trim();
const linkDe = l => {
  if (!l) return "";
  if (typeof l === "string") return l;
  if (Array.isArray(l)) { const alt = l.find(x => x && (x["@rel"] === "alternate" || !x["@rel"])) || l[0]; return linkDe(alt); }
  return l["@href"] || texto(l);
};
export function lerFeed(xml) {
  const d = parser.parse(xml);
  if (d.rss && d.rss.channel) {
    const itens = [].concat(d.rss.channel.item || []);
    return itens.map(i => ({ titulo: limpar(texto(i.title)), link: linkDe(i.link) || texto(i.guid), descricao: limpar(texto(i.description) || texto(i["content:encoded"])), data: new Date(texto(i.pubDate) || texto(i["dc:date"]) || Date.now()) }));
  }
  if (d.feed) {   // Atom
    const itens = [].concat(d.feed.entry || []);
    return itens.map(i => ({ titulo: limpar(texto(i.title)), link: linkDe(i.link), descricao: limpar(texto(i.summary) || texto(i.content)), data: new Date(texto(i.published) || texto(i.updated) || Date.now()) }));
  }
  if (d["rdf:RDF"]) {
    const itens = [].concat(d["rdf:RDF"].item || []);
    return itens.map(i => ({ titulo: limpar(texto(i.title)), link: texto(i.link), descricao: limpar(texto(i.description)), data: new Date(texto(i["dc:date"]) || Date.now()) }));
  }
  return [];
}

// ---------------- filtro por palavras-chave ----------------
const tirarAcento = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// palavra inteira (para "oud" não pegar "cloud"); com prefixo = aceita continuação ("perfum" → perfume, perfumaria)
const regra = (lista, prefixo = false) => new RegExp("(^|[^\\p{L}\\p{N}])(" + lista.map(p => tirarAcento(p).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")" + (prefixo ? "" : "(?=$|[^\\p{L}\\p{N}])"), "iu");
const RX = Object.fromEntries(Object.entries(CONFIG.palavras).map(([k, v]) => [k, regra(v)]));
const RX_PERFUME = regra(CONFIG.palavras_perfume, true);
// devolve a categoria da notícia, ou null se não interessa
export function classificar(item, categoriaFonte) {
  if (categoriaFonte && categoriaFonte !== "auto") return categoriaFonte;
  const t = tirarAcento(item.titulo + " " + item.descricao);
  if (RX.spfw.test(t)) return "spfw";
  if (RX.paris.test(t)) return "paris";
  if (RX.perfumaria.test(t) && RX_PERFUME.test(t)) return "perfumaria";   // precisa ser sobre perfume E sobre o mundo árabe
  return null;
}
export const idDe = link => createHash("sha1").update(String(link).replace(/[?#].*$/, "").replace(/\/$/, "")).digest("hex").slice(0, 24);

// ---------------- IA (Gemini): título e resumo em português ----------------
const esperar = ms => new Promise(r => setTimeout(r, ms));
export function pedidoIA(item, categoria, fonte) {
  return `Você escreve para o site da Rasaven, uma loja brasileira de perfumes árabes, moda e calçados.
Notícia original (pode estar em inglês, árabe, francês, espanhol ou português):
FONTE: ${fonte}
TÍTULO: ${item.titulo}
TRECHO: ${item.descricao.slice(0, 1200)}

Tarefa:
1. "relevante": true só se a notícia for mesmo sobre ${CATEGORIAS[categoria]}${categoria === "perfumaria" ? " (perfumes, marcas ou mercado de perfumaria do mundo árabe ou de inspiração árabe, como oud)" : ""}. Caso contrário, false.
2. "titulo": título curto em português do Brasil (até 90 caracteres), fiel à notícia.
3. "resumo": 1 ou 2 frases em português do Brasil, com SUAS palavras (não copie frases do trecho), só com fatos que estão no trecho. Não invente preços, datas ou nomes.
Responda só com o JSON pedido.`;
}
async function resumirComIA(item, categoria, fonte, chave) {
  const corpo = {
    contents: [{ role: "user", parts: [{ text: pedidoIA(item, categoria, fonte) }] }],
    generationConfig: {
      temperature: 0.3, responseMimeType: "application/json",
      responseSchema: { type: "OBJECT", properties: { relevante: { type: "BOOLEAN" }, titulo: { type: "STRING" }, resumo: { type: "STRING" } }, required: ["relevante", "titulo", "resumo"] }
    }
  };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`, {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": chave }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(60000)
  });
  if (r.status === 429) { const e = new Error("limite do Gemini atingido"); e.limite = true; throw e; }
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  const txt = j.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
  const o = JSON.parse(txt);
  return { relevante: !!o.relevante, titulo: limpar(o.titulo).slice(0, 140), resumo: limpar(o.resumo).slice(0, 400) };
}

// ---------------- principal ----------------
async function baixar(url) {
  const r = await fetch(url, { headers: { "User-Agent": "RasavenNoticias/1.0 (+site da loja Rasaven; leitor de RSS)", "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5" }, signal: AbortSignal.timeout(25000), redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

export async function rodar() {
  const chave = process.env.GEMINI_API_KEY, conta = process.env.FIREBASE_SA;
  if (!conta) { console.log("⚠ Segredo FIREBASE_SA não configurado: nada a fazer."); return; }
  if (!chave) { console.log("⚠ Segredo GEMINI_API_KEY não configurado: nada a fazer."); return; }
  const { initializeApp, cert } = await import("firebase-admin/app");
  const { getFirestore, Timestamp, FieldValue } = await import("firebase-admin/firestore");
  initializeApp({ credential: cert(JSON.parse(conta)) });
  const db = getFirestore();

  // 1) junta as notícias candidatas de todas as fontes
  const limite = Date.now() - DIAS_NOTICIA * 864e5, candidatos = new Map();
  for (const f of CONFIG.fontes.filter(f => f.ativa)) {
    try {
      const itens = lerFeed(await baixar(f.url));
      let n = 0;
      for (const it of itens) {
        if (!it.titulo || !/^https?:\/\//.test(it.link)) continue;
        if (!(it.data instanceof Date) || isNaN(it.data)) it.data = new Date();
        if (it.data.getTime() < limite) continue;
        const cat = classificar(it, f.categoria); if (!cat) continue;
        const id = idDe(it.link);
        if (!candidatos.has(id)) { candidatos.set(id, { ...it, id, categoria: cat, fonte: f.nome }); n++; }
      }
      console.log(`✓ ${f.nome} (${f.url}): ${itens.length} itens, ${n} interessam`);
    } catch (e) { console.log(`✗ ${f.nome} (${f.url}): ${e.message}`); }
  }
  // 2) tira as que já foram vistas (aprovadas ou recusadas antes)
  const lista = [...candidatos.values()];
  const vistos = new Set();
  for (let i = 0; i < lista.length; i += 100) {
    const refs = lista.slice(i, i + 100).map(c => db.collection("robo_vistos").doc(c.id));
    if (refs.length) (await db.getAll(...refs)).forEach(s => { if (s.exists) vistos.add(s.id); });
  }
  const novas = lista.filter(c => !vistos.has(c.id)).sort((a, b) => b.data - a.data);
  console.log(`→ ${novas.length} notícias novas para a IA (máx. ${MAX_IA_POR_RODADA} por rodada)`);

  // 3) IA: traduz, resume e confere se é mesmo do assunto
  let gravadas = 0, recusadas = 0;
  for (const c of novas.slice(0, MAX_IA_POR_RODADA)) {
    try {
      const r = await resumirComIA(c, c.categoria, c.fonte, chave);
      const lote = db.batch();
      lote.set(db.collection("robo_vistos").doc(c.id), { em: FieldValue.serverTimestamp(), relevante: r.relevante });
      if (r.relevante && r.titulo && r.resumo) {
        lote.set(db.collection("noticias").doc(c.id), {
          titulo: r.titulo, resumo: r.resumo, categoria: c.categoria, fonte: c.fonte, link: c.link,
          data: Timestamp.fromDate(c.data), criadoEm: FieldValue.serverTimestamp(), ia: true
        });
        gravadas++;
      } else recusadas++;
      await lote.commit();
    } catch (e) {
      console.log(`✗ IA (${c.titulo.slice(0, 60)}): ${e.message}`);
      if (e.limite) { console.log("⏸ Limite do Gemini: o resto fica para a próxima rodada."); break; }
    }
    await esperar(PAUSA_IA_MS);
  }
  console.log(`✓ ${gravadas} notícias publicadas, ${recusadas} descartadas pela IA`);

  // 4) limpeza: notícias muito velhas saem do site
  const velho = Timestamp.fromMillis(Date.now() - DIAS_GUARDAR * 864e5);
  for (const col of ["noticias", "robo_vistos"]) {
    const campo = col === "noticias" ? "data" : "em";
    const s = await db.collection(col).where(campo, "<", velho).limit(300).get();
    if (!s.empty) { const lote = db.batch(); s.docs.forEach(d => lote.delete(d.ref)); await lote.commit(); console.log(`🧹 ${s.size} registros antigos apagados de ${col}`); }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  rodar().catch(e => { console.error("✗ Erro no robô:", e); process.exit(1); });
}
