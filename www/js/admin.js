// Rasaven — painel da dona. Made by Evangelista PS
import { modoDemo, aoMudarUsuario, entrar, sair, esqueciSenha, trocarSenha, trocarEmail, lerProdutos, salvarProduto, excluirProduto, alternarProduto,
  lerLoja, salvarLoja, lerNewsletter, excluirEmail, CATEGORIAS, reais, esc } from "./dados.js";
import { abrirFoto, tratarFoto, versaoOriginal, preCarregarIA, miniatura } from "./foto-ia.js";

const $ = (s, el = document) => el.querySelector(s);
const toast = msg => { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), 2800); };
let produtos = [];

// ================= entrar / sair =================
$("#avisoDemo").hidden = !modoDemo;
$("#verSenha").onclick = () => { const i = $("#entSenha"), ver = i.type === "password"; i.type = ver ? "text" : "password"; $("#verSenha").setAttribute("aria-label", ver ? "Esconder senha" : "Mostrar senha"); };
$("#formEntrar").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("#entEmail").value, senha = $("#entSenha").value, erro = $("#entErro");
  erro.textContent = "";
  if (!modoDemo && !email) return erro.textContent = "Digite o e-mail.";
  if (!senha) return erro.textContent = "Digite a senha.";
  $("#btEntrar").disabled = true;
  try { await entrar(email, senha); $("#entSenha").value = ""; }
  catch (err) { erro.textContent = err.message; }
  $("#btEntrar").disabled = false;
});
$("#btEsqueci").onclick = async () => {
  const email = $("#entEmail").value.trim(), erro = $("#entErro");
  if (!modoDemo && !email) return erro.textContent = "Digite o seu e-mail acima e toque de novo em “Esqueci a senha”.";
  try { await esqueciSenha(email); erro.textContent = ""; toast("Enviamos um link para criar uma senha nova no seu e-mail."); }
  catch (err) { erro.textContent = err.message; }
};
$("#btSair").onclick = () => sair();

// ---------- minha conta: trocar e-mail e senha (dentro do painel) ----------
let usuarioAtual = null;
const camposSenha = ["#tsAtual", "#tsNova", "#tsRepete", "#teSenha", "#teNovo"];
function abaConta(qual) {
  document.querySelectorAll("[data-ts]").forEach(b => { const on = b.dataset.ts === qual; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
  $("#formEmail").hidden = qual !== "email"; $("#formSenha").hidden = qual !== "senha";
  setTimeout(() => $(qual === "email" ? "#teNovo" : "#tsAtual").focus(), 50);
}
document.querySelectorAll("[data-ts]").forEach(b => b.onclick = () => abaConta(b.dataset.ts));
function abrirSenha() {
  camposSenha.forEach(c => { $(c).value = ""; if (c !== "#teNovo") $(c).type = "password"; }); $("#tsVer").checked = false; $("#tsErro").textContent = ""; $("#teErro").textContent = "";
  $("#tsEmail").textContent = usuarioAtual && usuarioAtual.email || "";
  $("#janSenha").hidden = false; document.body.style.overflow = "hidden"; abaConta("email");
}
const fecharSenha = () => { camposSenha.forEach(c => $(c).value = ""); $("#janSenha").hidden = true; document.body.style.overflow = ""; $("#btSenha").focus(); };
$("#formEmail").addEventListener("submit", async e => {
  e.preventDefault();
  const novo = $("#teNovo").value.trim(), senha = $("#teSenha").value, erro = $("#teErro");
  erro.textContent = "";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(novo)) { erro.textContent = "Confira o e-mail novo."; return $("#teNovo").focus(); }
  if (!senha) { erro.textContent = "Digite a senha atual."; return $("#teSenha").focus(); }
  const bt = $("#teSalvar"); bt.disabled = true; bt.textContent = "Enviando…";
  try { await trocarEmail(novo, senha); fecharSenha(); toast("Enviamos um link para " + novo + ". Clique nele para confirmar a troca do e-mail."); }
  catch (err) { erro.textContent = err.message; }
  bt.disabled = false; bt.textContent = "Enviar link de confirmação";
});
$("#btSenha").onclick = abrirSenha;
document.querySelectorAll("[data-fechar-senha]").forEach(b => b.onclick = fecharSenha);
$("#janSenha").addEventListener("keydown", e => { if (e.key === "Escape") fecharSenha(); });
$("#tsVer").onchange = e => ["#tsAtual", "#tsNova", "#tsRepete"].forEach(c => $(c).type = e.target.checked ? "text" : "password");
$("#formSenha").addEventListener("submit", async e => {
  e.preventDefault();
  const atual = $("#tsAtual").value, nova = $("#tsNova").value, repete = $("#tsRepete").value, erro = $("#tsErro");
  erro.textContent = "";
  if (!atual) { erro.textContent = "Digite a senha atual."; return $("#tsAtual").focus(); }
  if (nova.length < 6) { erro.textContent = "A senha nova precisa ter pelo menos 6 caracteres."; return $("#tsNova").focus(); }
  if (nova !== repete) { erro.textContent = "As duas senhas novas não são iguais."; return $("#tsRepete").focus(); }
  if (nova === atual) { erro.textContent = "A senha nova precisa ser diferente da atual."; return $("#tsNova").focus(); }
  const bt = $("#tsSalvar"); bt.disabled = true; bt.textContent = "Salvando…";
  try { await trocarSenha(atual, nova); fecharSenha(); toast("Senha trocada! Use a senha nova da próxima vez que entrar."); }
  catch (err) { erro.textContent = err.message; }
  bt.disabled = false; bt.textContent = "Salvar senha nova";
});

aoMudarUsuario(u => {
  usuarioAtual = u;
  $("#telaEntrar").hidden = !!u; $("#telaPainel").hidden = !u;
  if (u) { carregarProdutos(); setTimeout(preCarregarIA, 1500); }   // já vai baixando a IA enquanto a dona olha a lista
  else setTimeout(() => $("#entEmail").focus(), 50);
});

// ================= abas =================
document.querySelectorAll(".aba").forEach(a => a.addEventListener("click", () => {
  document.querySelectorAll(".aba").forEach(b => { b.classList.toggle("on", b === a); b.setAttribute("aria-selected", b === a); });
  $("#abaProdutos").hidden = a.dataset.aba !== "produtos"; $("#abaLoja").hidden = a.dataset.aba !== "loja"; $("#abaNews").hidden = a.dataset.aba !== "news";
  if (a.dataset.aba === "loja") carregarLoja();
  if (a.dataset.aba === "news") carregarNews();
}));

// ================= produtos =================
async function carregarProdutos() {
  $("#lista").innerHTML = `<p class="vazio">Carregando…</p>`;
  try { produtos = await lerProdutos({ todos: true }); desenharLista(); }
  catch (e) { console.error(e); $("#lista").innerHTML = `<p class="vazio">Não foi possível carregar os produtos (${esc(e.code || e.message)}).</p>`; }
}
function desenharLista() {
  const t = $("#filtroTexto").value.trim().toLowerCase(), c = $("#filtroCat").value;
  const l = produtos.filter(p => (!c || p.categoria === c) && (!t || (p.nome + " " + (p.detalhe || "")).toLowerCase().includes(t)));
  const vis = produtos.filter(p => p.visivel !== false).length;
  $("#resumo").textContent = `${produtos.length} ${produtos.length === 1 ? "produto" : "produtos"} · ${vis} visíveis no site · ${produtos.filter(p => p.destaque).length} em destaque`;
  $("#lista").innerHTML = l.length ? l.map(p => `<div class="item${p.visivel === false ? " oculto" : ""}">
    <img src="${esc(p.miniatura || p.foto || "img/logo-simbolo.png")}" alt="">
    <div><h3>${esc(p.nome)}${p.detalhe ? " · " + esc(p.detalhe) : ""}</h3>
      <p>${CATEGORIAS[p.categoria] || ""} · <span class="preco">${p.preco > 0 ? reais(p.preco) : "sem preço"}</span>${p.precoAntigo > p.preco ? ` <s>${reais(p.precoAntigo)}</s>` : ""}</p>
      <div class="tags"><button type="button" class="tag${p.visivel !== false ? " on" : ""}" data-alt="visivel" data-id="${esc(p.id)}">${p.visivel !== false ? "✓ Visível" : "Oculto"}</button>
      <button type="button" class="tag${p.destaque ? " on" : ""}" data-alt="destaque" data-id="${esc(p.id)}">${p.destaque ? "★ Destaque" : "☆ Destaque"}</button></div></div>
    <div class="item-acoes"><button type="button" class="bt" data-editar="${esc(p.id)}">Editar</button><button type="button" class="bt bt2" data-excluir="${esc(p.id)}">Excluir</button></div></div>`).join("")
    : `<p class="vazio">${produtos.length ? "Nenhum produto com esse filtro." : "Nenhum produto ainda. Toque em “+ Novo produto” para cadastrar o primeiro."}</p>`;
}
$("#filtroTexto").addEventListener("input", desenharLista);
$("#filtroCat").addEventListener("change", desenharLista);
$("#lista").addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  const p = produtos.find(x => x.id === (b.dataset.id || b.dataset.editar || b.dataset.excluir));
  if (!p) return;
  if (b.dataset.editar) return abrirEditor(p);
  if (b.dataset.alt) {
    b.disabled = true;
    try { p[b.dataset.alt] = await alternarProduto(p, b.dataset.alt); desenharLista(); }
    catch (err) { toast("Não foi possível alterar: " + err.message); b.disabled = false; }
  }
  if (b.dataset.excluir) {
    if (!confirm(`Excluir “${p.nome}” do site? A foto também será apagada. Isso não tem volta.`)) return;
    try { await excluirProduto(p); produtos = produtos.filter(x => x !== p); desenharLista(); toast("Produto excluído."); }
    catch (err) { toast("Não foi possível excluir: " + err.message); }
  }
});

// ================= editor de produto + IA das fotos =================
let editando = null, entrada = null, fotoIA = null, fotoOrig = null, tratando = 0, alterado = false;
const numero = s => { s = String(s || "").trim().replace(/[^\d,.]/g, ""); if (s.includes(",")) s = s.replace(/\./g, "").replace(",", "."); return s ? +s : 0; };
const paraCampo = v => v ? String(v.toFixed(2)).replace(".", ",") : "";
const mostrar = (onde, fonte) => { const el = $(onde); el.innerHTML = ""; if (typeof fonte === "string") { const i = new Image(); i.src = fonte; i.alt = ""; el.appendChild(i); } else if (fonte) { fonte.removeAttribute("style"); el.appendChild(fonte); } else el.innerHTML = "<span>—</span>"; };

function abrirEditor(p = null) {
  editando = p; entrada = fotoIA = fotoOrig = null; alterado = false;
  $("#edTitulo").textContent = p ? "Editar produto" : "Novo produto";
  $("#pNome").value = p ? p.nome : ""; $("#pDetalhe").value = p ? p.detalhe || "" : "";
  $("#pCat").value = p ? p.categoria : ($("#filtroCat").value || "perfumes");
  $("#pPreco").value = p ? paraCampo(p.preco) : ""; $("#pAntigo").value = p ? paraCampo(p.precoAntigo) : "";
  $("#pDesc").value = p ? p.descricao || "" : ""; $("#pDestaque").checked = p ? !!p.destaque : false; $("#pVisivel").checked = p ? p.visivel !== false : true;
  mostrar("#fotoAntes", p && (p.miniatura || p.foto) ? p.miniatura || p.foto : null); mostrar("#fotoDepois", null);
  if (!(p && (p.miniatura || p.foto))) $("#fotoAntes").innerHTML = "<span>Sem foto</span>";
  $("#opcoes").disabled = true; $("#usar").hidden = true; $("#iaMsg").textContent = p && (p.miniatura || p.foto) ? "Para trocar a foto, escolha uma nova." : ""; $("#iaBarra").hidden = true;
  $("#edErro").textContent = ""; $("#arquivo").value = "";
  $("#editor").hidden = false; document.body.style.overflow = "hidden";
  setTimeout(() => $("#pNome").focus(), 50);
}
function fecharEditor(perguntar = true) {
  if (perguntar && alterado && !confirm("Sair sem salvar as mudanças?")) return;
  $("#editor").hidden = true; document.body.style.overflow = ""; tratando++;
}
$("#btNovo").onclick = () => abrirEditor();
$("#edFechar").onclick = () => fecharEditor(); $("#edCancelar").onclick = () => fecharEditor();
$("#editor").addEventListener("keydown", e => { if (e.key === "Escape") fecharEditor(); });
$("#formProduto").addEventListener("input", () => { alterado = true; });

$("#arquivo").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp|heic)$/i.test(f.name)) return toast("Escolha uma foto (JPG, PNG ou WebP).");
  alterado = true;
  try {
    entrada = await abrirFoto(f);
    const prev = document.createElement("canvas"); prev.width = entrada.width; prev.height = entrada.height; prev.getContext("2d").drawImage(entrada, 0, 0);
    mostrar("#fotoAntes", prev);
    fotoOrig = await versaoOriginal(entrada);
    $("#opcoes").disabled = false;
    await rodarIA();
  } catch (err) { console.error(err); $("#iaMsg").textContent = err.message || "Não consegui abrir esta foto."; }
});
async function rodarIA() {
  if (!entrada) return;
  const vez = ++tratando;
  $("#edSalvar").disabled = true; $("#usar").hidden = true; $("#iaBarra").hidden = false; $("#iaBarra i").style.width = "0";
  mostrar("#fotoDepois", null); $("#fotoDepois").innerHTML = "<span>A IA está trabalhando…</span>";
  const op = { tirarFundo: $("#opFundo").checked, fundo: $("input[name=fundo]:checked").value, sombra: $("#opSombra").checked, luz: $("#opLuz").checked, nitidez: $("#opNitidez").checked };
  try {
    const r = await tratarFoto(entrada, op, (pct, msg) => { if (vez !== tratando) return; $("#iaMsg").textContent = msg + (pct && pct < 100 ? ` ${pct}%` : ""); $("#iaBarra i").style.width = pct + "%"; });
    if (vez !== tratando) return;
    fotoIA = r; mostrar("#fotoDepois", r.canvas);
    $("#iaMsg").textContent = `Pronto! Foto tratada (${Math.round(r.blob.size / 1024)} KB). Confira o antes e depois.`;
    $("#usar").hidden = false; $("input[name=usar][value=ia]").checked = true;
  } catch (err) {
    if (vez !== tratando) return;
    console.error(err); fotoIA = null;
    $("#iaMsg").textContent = "A IA não conseguiu tratar esta foto (" + (err.message || "erro") + "). Você pode salvar com a foto original.";
    mostrar("#fotoDepois", fotoOrig && fotoOrig.canvas); $("#usar").hidden = false; $("input[name=usar][value=original]").checked = true;
  }
  $("#iaBarra").hidden = true; $("#edSalvar").disabled = false;
}
let tOp = null;
$("#opcoes").addEventListener("change", () => { $("#opSombra").disabled = !$("#opFundo").checked; document.querySelectorAll("input[name=fundo]").forEach(r => r.disabled = !$("#opFundo").checked); clearTimeout(tOp); tOp = setTimeout(rodarIA, 300); });
$("#usar").addEventListener("change", () => { const ia = $("input[name=usar]:checked").value === "ia"; mostrar("#fotoDepois", ia && fotoIA ? fotoIA.canvas : fotoOrig && fotoOrig.canvas); });

$("#formProduto").addEventListener("submit", async e => {
  e.preventDefault();
  const erro = $("#edErro"); erro.textContent = "";
  const nome = $("#pNome").value.trim(), preco = numero($("#pPreco").value), antigo = numero($("#pAntigo").value);
  if (!nome) { erro.textContent = "Digite o nome do produto."; return $("#pNome").focus(); }
  if (!preco) { erro.textContent = "Digite o preço (ex.: 199,90)."; return $("#pPreco").focus(); }
  if (antigo && antigo <= preco) { erro.textContent = "O preço antigo precisa ser maior que o preço atual."; return $("#pAntigo").focus(); }
  if (!editando && !entrada) { erro.textContent = "Escolha uma foto do produto."; return; }
  const usarIA = $("input[name=usar]:checked").value === "ia" && fotoIA;
  const escolhida = entrada ? (usarIA ? fotoIA : fotoOrig) : null;
  const bt = $("#edSalvar"); bt.disabled = true; bt.textContent = escolhida ? "Enviando a foto…" : "Salvando…";
  try {
    await salvarProduto({ ...(editando || {}), nome, detalhe: $("#pDetalhe").value, categoria: $("#pCat").value, preco, precoAntigo: antigo || null,
      descricao: $("#pDesc").value, destaque: $("#pDestaque").checked, visivel: $("#pVisivel").checked },
      escolhida ? { foto: escolhida.blob, mini: await miniatura(escolhida.canvas) } : null);
    fecharEditor(false); toast(editando ? "Produto atualizado. Já está no site." : "Produto cadastrado. Já está no site."); carregarProdutos();
  } catch (err) { console.error(err); erro.textContent = "Não foi possível salvar: " + (/permission-denied/.test(err.code || "") ? "sem permissão (confira se entrou com o e-mail da dona e se as regras do Firebase foram enviadas)" : err.message); }
  bt.disabled = false; bt.textContent = "Salvar produto";
});

// ================= dados da loja =================
async function carregarLoja() {
  try { const l = await lerLoja(); for (const el of $("#formLoja").elements) if (el.name) el.value = l[el.name] || ""; }
  catch (e) { $("#lojaMsg").textContent = "Não foi possível carregar: " + e.message; }
}
$("#formLoja").addEventListener("submit", async e => {
  e.preventDefault();
  const dados = {}; for (const el of e.target.elements) if (el.name) dados[el.name] = el.value;
  const bt = e.target.querySelector("button"); bt.disabled = true;
  try { await salvarLoja(dados); $("#lojaMsg").textContent = "Salvo! Os textos já aparecem no site."; setTimeout(() => $("#lojaMsg").textContent = "", 4000); }
  catch (err) { $("#lojaMsg").textContent = "Não foi possível salvar: " + err.message; }
  bt.disabled = false;
});

// ================= newsletter =================
let emails = [];
async function carregarNews() {
  $("#newsLista").innerHTML = "<li>Carregando…</li>";
  try { emails = await lerNewsletter(); } catch (e) { $("#newsLista").innerHTML = `<li>Não foi possível carregar: ${esc(e.message)}</li>`; return; }
  $("#newsResumo").textContent = `${emails.length} ${emails.length === 1 ? "pessoa cadastrada" : "pessoas cadastradas"} para receber novidades.`;
  $("#newsLista").innerHTML = emails.length ? emails.map((n, i) => `<li><span>${esc(n.email)} <small>${n.criadoEm ? new Date(n.criadoEm).toLocaleDateString("pt-BR") : ""}</small></span><button type="button" class="link" data-tirar="${i}">Remover</button></li>`).join("") : "<li>Ninguém se cadastrou ainda.</li>";
}
$("#newsLista").addEventListener("click", async e => {
  const b = e.target.closest("[data-tirar]"); if (!b) return;
  const n = emails[+b.dataset.tirar]; if (!confirm(`Remover ${n.email} da lista?`)) return;
  try { await excluirEmail(n); carregarNews(); } catch (err) { toast(err.message); }
});
$("#btCopiar").onclick = async () => { try { await navigator.clipboard.writeText(emails.map(n => n.email).join(", ")); toast("E-mails copiados."); } catch (e) { toast("Não foi possível copiar."); } };
$("#btCsv").onclick = () => {
  const csv = "email;data\n" + emails.map(n => `${n.email};${n.criadoEm ? new Date(n.criadoEm).toLocaleDateString("pt-BR") : ""}`).join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = "rasaven-newsletter.csv"; a.click();
};
