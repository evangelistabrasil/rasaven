// Rasaven — vitrine. Made by Evangelista PS
import { lerProdutos, lerLoja, lerFoto, lerNoticias, assinarNewsletter, CATEGORIAS, modoDemo, reais, esc } from "./dados.js";

const $ = (s, el = document) => el.querySelector(s);
const NOME_CAT = { perfumes: "Perfume", moda: "Moda", calcados: "Calçados" };
let produtos = [], loja = {}, filtro = "", busca = "";

const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), 2600); };
$("#ano").textContent = new Date().getFullYear();

// ---------- dados da loja (textos editáveis no painel) ----------
const soNumeros = s => String(s || "").replace(/\D/g, "");
function aplicarLoja() {
  document.querySelectorAll("[data-loja]").forEach(el => {
    const v = loja[el.dataset.loja];
    if (v) el.textContent = (el.dataset.pre || "") + v + (el.dataset.pos || "");
  });
}
const linkZap = texto => {
  let n = soNumeros(loja.whatsapp);
  if (n && n.length <= 11) n = "55" + n;   // número brasileiro sem o código do país
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(texto)}` : null;
};

// ---------- cartões de produto ----------
const precoHTML = p => p.preco > 0 ? `${p.precoAntigo > p.preco ? `<s>${reais(p.precoAntigo)}</s>` : ""}${reais(p.preco)}` : (modoDemo ? "[PREÇO]" : "Consulte");
const titulo = p => p.nome + (p.detalhe ? " · " + p.detalhe : "");
const cartao = p => `<article class="prod">
  <button type="button" class="prod-foto" data-ver="${esc(p.id)}" aria-label="Ver ${esc(titulo(p))}">
    <img src="${esc(p.miniatura || p.foto || "img/logo-simbolo.png")}" alt="${esc(p.nome)}" loading="lazy">
    ${p.precoAntigo > p.preco && p.preco > 0 ? `<span class="selo">Oferta</span>` : ""}</button>
  <p class="prod-cat">${NOME_CAT[p.categoria] || ""}</p>
  <h3><button type="button" data-ver="${esc(p.id)}">${esc(titulo(p))}</button></h3>
  <p class="prod-preco">${precoHTML(p)}</p>
  <button type="button" class="bt" data-add="${esc(p.id)}">Adicionar à sacola</button></article>`;

function desenhar() {
  let dest = produtos.filter(p => p.destaque);
  if (!dest.length) dest = produtos.slice(0, 8);
  $("#gradeDestaques").innerHTML = dest.length ? dest.slice(0, 12).map(cartao).join("") : `<p class="vazio">Novidades chegando em breve.</p>`;
  const b = busca.toLowerCase();
  const lista = produtos.filter(p => (!filtro || p.categoria === filtro) && (!b || (p.nome + " " + p.detalhe + " " + p.descricao).toLowerCase().includes(b)));
  $("#gradeCatalogo").innerHTML = lista.length ? lista.map(cartao).join("") : `<p class="vazio">${b ? "Nenhum produto encontrado para “" + esc(busca) + "”." : "Nenhum produto nesta categoria ainda."}</p>`;
  $("#tituloCatalogo").textContent = b ? "Resultados da busca" : filtro ? CATEGORIAS[filtro] : "Todos os produtos";
  document.querySelectorAll(".chip[data-filtro]").forEach(c => { const on = c.dataset.filtro === filtro; c.classList.toggle("on", on); c.setAttribute("aria-selected", on); });
}
const filtrar = cat => { filtro = cat; desenhar(); };
document.querySelectorAll(".chip[data-filtro]").forEach(c => c.addEventListener("click", () => filtrar(c.dataset.filtro)));
document.addEventListener("click", e => { const a = e.target.closest("a[data-cat]"); if (a) filtrar(a.dataset.cat); });

// ---------- busca ----------
$("#btBusca").addEventListener("click", () => {
  const cx = $("#caixaBusca"), abrir = cx.hidden; cx.hidden = !abrir; $("#btBusca").setAttribute("aria-expanded", abrir);
  if (abrir) $("#campoBusca").focus(); else { busca = ""; $("#campoBusca").value = ""; desenhar(); }
});
let tb = null;
$("#campoBusca").addEventListener("input", e => {
  clearTimeout(tb); tb = setTimeout(() => { busca = e.target.value.trim(); filtro = ""; desenhar(); if (busca) $("#produtos").scrollIntoView({ behavior: "smooth" }); }, 250);
});

// ---------- janelas ----------
let focoAntes = null;
const abrirJanela = el => { focoAntes = document.activeElement; el.hidden = false; document.body.style.overflow = "hidden"; const f = el.querySelector(".fechar"); if (f) f.focus(); };
const fecharJanela = el => { el.hidden = true; document.body.style.overflow = ""; if (focoAntes) focoAntes.focus(); };
document.querySelectorAll(".modal,.gaveta").forEach(m => m.addEventListener("click", e => { if (e.target.closest("[data-fechar]")) fecharJanela(m); }));
addEventListener("keydown", e => { if (e.key === "Escape") document.querySelectorAll(".modal:not([hidden]),.gaveta:not([hidden])").forEach(fecharJanela); });

// ---------- detalhe do produto ----------
let atual = null, qtd = 1;
function verProduto(id) {
  const p = produtos.find(x => x.id === id); if (!p) return;
  atual = p; qtd = 1;
  $("#mpFoto").src = p.miniatura || p.foto || "img/logo-simbolo.png"; $("#mpFoto").alt = p.nome;
  lerFoto(p).then(url => { if (url && atual === p) $("#mpFoto").src = url; }).catch(() => {});   // troca pela foto grande
  $("#mpCat").textContent = CATEGORIAS[p.categoria] || "";
  $("#mpNome").textContent = p.nome; $("#mpDet").textContent = p.detalhe || ""; $("#mpDet").hidden = !p.detalhe;
  $("#mpPreco").innerHTML = p.preco > 0 ? reais(p.preco) : (modoDemo ? "[PREÇO]" : "Consulte");
  $("#mpAntigo").textContent = p.precoAntigo > p.preco && p.preco > 0 ? reais(p.precoAntigo) : "";
  $("#mpDesc").textContent = p.descricao || ""; $("#mpQtd").textContent = 1;
  const z = linkZap(`Olá! Tenho interesse em: ${titulo(p)}${p.preco > 0 ? " (" + reais(p.preco) + ")" : ""}`);
  $("#mpZap").hidden = !z; if (z) $("#mpZap").href = z;
  abrirJanela($("#modalProduto"));
}
$("#mpMenos").onclick = () => { qtd = Math.max(1, qtd - 1); $("#mpQtd").textContent = qtd; };
$("#mpMais").onclick = () => { qtd = Math.min(99, qtd + 1); $("#mpQtd").textContent = qtd; };
$("#mpAdd").onclick = () => { if (atual) { adicionar(atual.id, qtd); fecharJanela($("#modalProduto")); } };
document.addEventListener("click", e => {
  const v = e.target.closest("[data-ver]"); if (v) return verProduto(v.dataset.ver);
  const a = e.target.closest("[data-add]"); if (a) adicionar(a.dataset.add, 1);
});

// ---------- sacola (fica guardada no navegador do cliente) ----------
let sacola = [];
try { sacola = JSON.parse(localStorage.getItem("rasaven-sacola")) || []; } catch (e) {}
const guardar = () => { try { localStorage.setItem("rasaven-sacola", JSON.stringify(sacola)); } catch (e) {} };
function adicionar(id, n) {
  const p = produtos.find(x => x.id === id); if (!p) return;
  const it = sacola.find(x => x.id === id);
  if (it) it.qtd = Math.min(99, it.qtd + n); else sacola.push({ id, qtd: n });
  guardar(); contarSacola(); toast("Adicionado à sacola: " + p.nome);
}
function contarSacola() {
  sacola = sacola.filter(it => produtos.some(p => p.id === it.id));   // tira o que saiu da loja
  const n = sacola.reduce((s, it) => s + it.qtd, 0), c = $("#contaSacola");
  c.hidden = !n; c.textContent = n; $("#btSacola").setAttribute("aria-label", `Sacola de compras, ${n} ${n === 1 ? "item" : "itens"}`);
}
function desenharSacola() {
  const itens = sacola.map(it => ({ ...it, p: produtos.find(x => x.id === it.id) })).filter(it => it.p);
  $("#gvItens").innerHTML = itens.length ? itens.map(({ p, qtd }) => `<div class="gv-item">
    <img src="${esc(p.miniatura || p.foto || "img/logo-simbolo.png")}" alt="">
    <div><b>${esc(titulo(p))}</b><small>${p.preco > 0 ? reais(p.preco) : "Consulte"}</small>
      <div class="gv-q"><button type="button" data-q="${esc(p.id)}" data-d="-1" aria-label="Menos">−</button><span>${qtd}</span><button type="button" data-q="${esc(p.id)}" data-d="1" aria-label="Mais">+</button></div></div>
    <button type="button" class="gv-tirar" data-tirar="${esc(p.id)}" aria-label="Tirar ${esc(p.nome)}">×</button></div>`).join("")
    : `<p class="vazio">Sua sacola está vazia.</p>`;
  const total = itens.reduce((s, it) => s + (it.p.preco || 0) * it.qtd, 0);
  $("#gvTotal").textContent = reais(total);
  $("#gvFinalizar").disabled = !itens.length;
}
$("#gvItens").addEventListener("click", e => {
  const q = e.target.closest("[data-q]"), t = e.target.closest("[data-tirar]");
  if (q) { const it = sacola.find(x => x.id === q.dataset.q); it.qtd = Math.max(1, Math.min(99, it.qtd + +q.dataset.d)); }
  if (t) sacola = sacola.filter(x => x.id !== t.dataset.tirar);
  if (q || t) { guardar(); contarSacola(); desenharSacola(); }
});
$("#btSacola").addEventListener("click", () => { desenharSacola(); abrirJanela($("#gaveta")); });
$("#gvFinalizar").addEventListener("click", () => {
  const itens = sacola.map(it => ({ ...it, p: produtos.find(x => x.id === it.id) })).filter(it => it.p);
  const total = itens.reduce((s, it) => s + (it.p.preco || 0) * it.qtd, 0);
  const txt = "Olá! Quero fazer este pedido na Rasaven:\n\n" + itens.map(it => `• ${it.qtd}x ${titulo(it.p)}${it.p.preco > 0 ? " — " + reais(it.p.preco * it.qtd) : ""}`).join("\n") + `\n\nTotal: ${reais(total)}`;
  const z = linkZap(txt);
  if (!z) return toast("O WhatsApp da loja ainda não foi configurado.");
  open(z, "_blank", "noopener");
});

// ---------- notícias do robô ----------
let noticias = [], nfiltro = "perfumaria", nMostrar = 9;
const dataBR = ms => ms ? new Date(ms).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : "";
const linkSeguro = u => /^https?:\/\//i.test(u || "") ? u : "#";
function desenharNoticias() {
  const l = noticias.filter(n => n.categoria === nfiltro);
  const g = $("#gradeNoticias");
  g.innerHTML = l.length ? l.slice(0, nMostrar).map(n => `<a class="noticia" href="${esc(linkSeguro(n.link))}" target="_blank" rel="noopener nofollow">
    <p class="n-meta">${esc(n.fonte)}${n.data ? " · " + esc(dataBR(n.data)) : ""}</p>
    <h3>${esc(n.titulo)}</h3><p class="n-resumo">${esc(n.resumo)}</p><span class="n-ler">Ler na fonte ↗</span></a>`).join("")
    + (l.length > nMostrar ? `<p class="vazio mais-noticias"><button type="button" class="bt bt-contorno" id="maisNoticias">Ver mais notícias</button></p>` : "")
    : `<p class="vazio">${noticias.length ? "Ainda não há notícias recentes neste assunto. Volte em breve!" : "As notícias aparecem aqui em breve."}</p>`;
  const b = $("#maisNoticias"); if (b) b.onclick = () => { nMostrar += 9; desenharNoticias(); };
  document.querySelectorAll("[data-nfiltro]").forEach(c => { const on = c.dataset.nfiltro === nfiltro; c.classList.toggle("on", on); c.setAttribute("aria-selected", on); });
}
document.querySelectorAll("[data-nfiltro]").forEach(c => c.addEventListener("click", () => { nfiltro = c.dataset.nfiltro; nMostrar = 9; desenharNoticias(); }));
lerNoticias().then(l => {
  noticias = l;
  if (!noticias.some(n => n.categoria === nfiltro)) { const outra = ["perfumaria", "paris", "spfw"].find(c => noticias.some(n => n.categoria === c)); if (outra) nfiltro = outra; }
  desenharNoticias();
}).catch(e => { console.error(e); $("#gradeNoticias").innerHTML = `<p class="vazio">Não foi possível carregar as notícias agora.</p>`; });

// ---------- newsletter ----------
$("#formNews").addEventListener("submit", async e => {
  e.preventDefault();
  const bt = $("#formNews button"), msg = $("#newsMsg"); bt.disabled = true;
  try { await assinarNewsletter($("#email-news").value); msg.textContent = "Obrigado! Você vai receber as novidades da Rasaven."; $("#email-news").value = ""; }
  catch (err) { msg.textContent = err.message === "E-mail inválido" ? "Confira o e-mail digitado." : "Não foi possível cadastrar agora. Tente de novo."; }
  bt.disabled = false;
});

// ---------- início ----------
(async () => {
  try { [produtos, loja] = await Promise.all([lerProdutos(), lerLoja()]); }
  catch (e) { console.error(e); $("#gradeDestaques").innerHTML = `<p class="vazio">Não foi possível carregar os produtos. Verifique a internet e recarregue a página.</p>`; return; }
  aplicarLoja(); desenhar(); contarSacola();
})();
