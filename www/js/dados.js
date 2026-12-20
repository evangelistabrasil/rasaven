// Rasaven — acesso aos dados (Firebase ou modo demonstração). Made by Evangelista PS
import * as CFG from "./config.js";
const { firebaseConfig, SENHA_DEMO } = CFG;
const UID_DONA = CFG.UID_DONA || "";   // conta da dona (o e-mail pode mudar; o UID não)

export const modoDemo = !firebaseConfig.apiKey;
export const CATEGORIAS = { perfumes: "Perfumes", moda: "Moda", calcados: "Calçados" };

// ---------------- modo demonstração (tudo fica neste navegador) ----------------
const CHAVE = "rasaven-demo";
const EXEMPLOS = [
  { id: "ex1", nome: "[NOME DO PERFUME]", detalhe: "100 ml", categoria: "perfumes", preco: 0, foto: "img/exemplo-perfume-100.webp", destaque: true, visivel: true, descricao: "", ordem: 1 },
  { id: "ex2", nome: "[NOME DA PEÇA]", detalhe: "", categoria: "moda", preco: 0, foto: "img/exemplo-moda.webp", destaque: true, visivel: true, descricao: "", ordem: 2 },
  { id: "ex3", nome: "[NOME DO CALÇADO]", detalhe: "", categoria: "calcados", preco: 0, foto: "img/exemplo-calcado.webp", destaque: true, visivel: true, descricao: "", ordem: 3 },
  { id: "ex4", nome: "[NOME DO PERFUME]", detalhe: "50 ml", categoria: "perfumes", preco: 0, foto: "img/exemplo-perfume-50.webp", destaque: true, visivel: true, descricao: "", ordem: 4 }
];
const demoLer = () => {
  try { const d = JSON.parse(localStorage.getItem(CHAVE)); if (d && d.produtos) return d; } catch (e) {}
  return { produtos: EXEMPLOS.map(p => ({ ...p, criadoEm: Date.now() - p.ordem * 1000 })), loja: {}, news: [] };
};
const demoGravar = d => {
  try { localStorage.setItem(CHAVE, JSON.stringify(d)); }
  catch (e) { throw new Error("O navegador ficou sem espaço para o modo demonstração. Exclua alguns produtos de teste."); }
};
const blobParaDataURL = b => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = erro; r.readAsDataURL(b); });
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ordenar = l => l.sort((a, b) => (b.criadoEm || 0) - (a.criadoEm || 0));

// ---------------- Firebase (carregado só quando precisa) ----------------
let fb = null, app = null;
async function base(admin = false) {
  if (fb && (!admin || fb.getAuth)) return fb;
  fb = await import(admin ? "../vendor/firebase/admin.js" : "../vendor/firebase/site.js");
  if (!app) app = fb.initializeApp(firebaseConfig);
  return fb;
}
const tempo = v => (v && v.toMillis ? v.toMillis() : v || 0);

// ================= leitura (site e painel) =================
export async function lerProdutos({ todos = false } = {}) {
  if (modoDemo) { const l = ordenar(demoLer().produtos); return todos ? l : l.filter(p => p.visivel !== false); }
  const f = await base();
  const snap = await f.getDocs(f.collection(f.getFirestore(app), "produtos"));
  const l = ordenar(snap.docs.map(d => ({ id: d.id, ...d.data(), criadoEm: tempo(d.data().criadoEm) })));
  return todos ? l : l.filter(p => p.visivel !== false);
}
export async function lerLoja() {
  if (modoDemo) return demoLer().loja || {};
  const f = await base();
  const s = await f.getDoc(f.doc(f.getFirestore(app), "config", "loja"));
  return s.exists() ? s.data() : {};
}
// notícias do robô (as mais novas primeiro)
export async function lerNoticias(qtd = 60) {
  if (modoDemo) return [];
  const f = await base();
  const s = await f.getDocs(f.query(f.collection(f.getFirestore(app), "noticias"), f.orderBy("data", "desc"), f.limit(qtd)));
  return s.docs.map(d => ({ id: d.id, ...d.data(), data: tempo(d.data().data) }));
}
export async function assinarNewsletter(email) {
  email = String(email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 120) throw new Error("E-mail inválido");
  if (modoDemo) { const d = demoLer(); if (!d.news.some(n => n.email === email)) d.news.push({ email, criadoEm: Date.now() }); demoGravar(d); return; }
  const f = await base();
  await f.addDoc(f.collection(f.getFirestore(app), "newsletter"), { email, criadoEm: f.serverTimestamp() });
}

// ================= painel da dona =================
let usuarioDemo = null; const ouvintes = [];
export async function aoMudarUsuario(cb) {
  if (modoDemo) { try { usuarioDemo = sessionStorage.getItem("rasaven-demo-login") ? { email: "demonstração" } : null; } catch (e) {} ouvintes.push(cb); cb(usuarioDemo); return; }
  const f = await base(true);
  f.onAuthStateChanged(f.getAuth(app), u => cb(u && (!UID_DONA || u.uid === UID_DONA) ? u : null));
}
export async function entrar(email, senha) {
  if (modoDemo) {
    if (senha !== SENHA_DEMO) throw new Error("Senha incorreta");
    usuarioDemo = { email: email || "demonstração" }; try { sessionStorage.setItem("rasaven-demo-login", "1"); } catch (e) {}
    ouvintes.forEach(cb => cb(usuarioDemo)); return;
  }
  const f = await base(true);
  let cred;
  try { cred = await f.signInWithEmailAndPassword(f.getAuth(app), email.trim(), senha); }
  catch (e) {
    const c = e.code || "";
    if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) throw new Error("E-mail ou senha incorretos");
    if (/too-many-requests/.test(c)) throw new Error("Muitas tentativas. Espere alguns minutos e tente de novo");
    if (/network/.test(c)) throw new Error("Sem internet. Verifique a conexão");
    throw new Error("Não foi possível entrar (" + c + ")");
  }
  if (UID_DONA && cred.user.uid !== UID_DONA) { await f.signOut(f.getAuth(app)); throw new Error("Este e-mail não tem acesso ao painel"); }
}
export async function sair() {
  if (modoDemo) { usuarioDemo = null; try { sessionStorage.removeItem("rasaven-demo-login"); } catch (e) {} ouvintes.forEach(cb => cb(null)); return; }
  const f = await base(true); await f.signOut(f.getAuth(app));
}
// troca o e-mail da dona: o Firebase manda um link de confirmação para o e-mail NOVO;
// o e-mail só muda depois que ela clicar nesse link (assim um erro de digitação não tranca o painel)
export async function trocarEmail(novo, senha) {
  if (modoDemo) throw new Error("No modo demonstração não dá para trocar o e-mail");
  novo = String(novo || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(novo)) throw new Error("Confira o e-mail novo");
  const f = await base(true), u = f.getAuth(app).currentUser;
  if (!u) throw new Error("Entre de novo no painel e tente outra vez");
  if (novo === (u.email || "").toLowerCase()) throw new Error("Esse já é o seu e-mail atual");
  try {
    await f.reauthenticateWithCredential(u, f.EmailAuthProvider.credential(u.email, senha));
    await f.verifyBeforeUpdateEmail(u, novo);
  } catch (e) {
    const c = e.code || "";
    if (/invalid-credential|wrong-password/.test(c)) throw new Error("A senha atual está incorreta");
    if (/email-already-in-use/.test(c)) throw new Error("Esse e-mail já é usado por outra conta");
    if (/invalid-email/.test(c)) throw new Error("Confira o e-mail novo");
    if (/too-many-requests/.test(c)) throw new Error("Muitas tentativas. Espere alguns minutos e tente de novo");
    if (/network/.test(c)) throw new Error("Sem internet. Verifique a conexão");
    throw new Error("Não foi possível trocar o e-mail (" + c + ")");
  }
}
// troca a senha de quem está no painel (o Firebase pede a senha atual para confirmar que é a dona)
export async function trocarSenha(atual, nova) {
  if (modoDemo) throw new Error("No modo demonstração a senha é fixa: " + SENHA_DEMO);
  if (String(nova).length < 6) throw new Error("A senha nova precisa ter pelo menos 6 caracteres");
  const f = await base(true), u = f.getAuth(app).currentUser;
  if (!u) throw new Error("Entre de novo no painel e tente outra vez");
  try {
    await f.reauthenticateWithCredential(u, f.EmailAuthProvider.credential(u.email, atual));
    await f.updatePassword(u, nova);
  } catch (e) {
    const c = e.code || "";
    if (/invalid-credential|wrong-password/.test(c)) throw new Error("A senha atual está incorreta");
    if (/weak-password|password-does-not-meet/.test(c)) throw new Error("Senha nova fraca demais. Use pelo menos 6 caracteres, misturando letras e números");
    if (/too-many-requests/.test(c)) throw new Error("Muitas tentativas. Espere alguns minutos e tente de novo");
    if (/network/.test(c)) throw new Error("Sem internet. Verifique a conexão");
    throw new Error("Não foi possível trocar a senha (" + c + ")");
  }
}
export async function esqueciSenha(email) {
  if (modoDemo) throw new Error("No modo demonstração a senha é: " + SENHA_DEMO);
  const f = await base(true); await f.sendPasswordResetEmail(f.getAuth(app), email.trim());
}

// salva (cria ou altera) um produto. "imagens" = { foto: Blob, mini: Blob } já tratadas, ou null para manter as atuais.
// As fotos ficam no próprio Firestore (plano grátis do Firebase, sem Storage):
//   produtos/{id}.miniatura → foto pequena da vitrine;  fotos/{id}.foto → foto grande da página do produto.
export async function salvarProduto(p, imagens) {
  const dados = {
    nome: String(p.nome || "").trim().slice(0, 120), detalhe: String(p.detalhe || "").trim().slice(0, 80),
    categoria: CATEGORIAS[p.categoria] ? p.categoria : "perfumes",
    preco: Math.max(0, Math.round((+p.preco || 0) * 100) / 100),
    precoAntigo: p.precoAntigo ? Math.max(0, Math.round(+p.precoAntigo * 100) / 100) : null,
    descricao: String(p.descricao || "").trim().slice(0, 2000),
    destaque: !!p.destaque, visivel: p.visivel !== false
  };
  const foto = imagens ? await blobParaDataURL(imagens.foto) : null, mini = imagens ? await blobParaDataURL(imagens.mini) : null;
  if (foto && foto.length > 950000) throw new Error("A foto ficou grande demais. Tente outra foto.");
  if (modoDemo) {
    const d = demoLer(); let alvo = p.id && d.produtos.find(x => x.id === p.id);
    if (!alvo) { alvo = { id: novoId(), criadoEm: Date.now() }; d.produtos.push(alvo); }
    Object.assign(alvo, dados, { atualizadoEm: Date.now() });
    if (foto) { alvo.foto = foto; alvo.miniatura = mini; }
    demoGravar(d); return alvo.id;
  }
  const f = await base(true), db = f.getFirestore(app);
  const id = p.id || f.doc(f.collection(db, "produtos")).id;
  const lote = f.writeBatch(db);
  if (foto) { dados.miniatura = mini; dados.temFoto = true; lote.set(f.doc(db, "fotos", id), { foto }); }
  dados.atualizadoEm = f.serverTimestamp();
  if (!p.id) dados.criadoEm = f.serverTimestamp();
  lote.set(f.doc(db, "produtos", id), dados, { merge: true });
  await lote.commit();   // produto e foto são gravados juntos (ou nenhum dos dois)
  return id;
}
// foto grande do produto (a vitrine usa só a miniatura)
const cacheFotos = new Map();
export async function lerFoto(p) {
  if (!p) return null;
  if (modoDemo || !p.temFoto) return p.foto || p.miniatura || null;
  if (cacheFotos.has(p.id)) return cacheFotos.get(p.id);
  const f = await base();
  const s = await f.getDoc(f.doc(f.getFirestore(app), "fotos", p.id));
  const url = s.exists() ? s.data().foto : p.miniatura;
  cacheFotos.set(p.id, url); return url;
}
export async function alternarProduto(p, campo) {   // liga/desliga "visivel" ou "destaque"
  const v = campo === "visivel" ? p.visivel === false : !p.destaque;
  if (modoDemo) { const d = demoLer(), a = d.produtos.find(x => x.id === p.id); if (a) a[campo] = v; demoGravar(d); return v; }
  const f = await base(true);
  await f.updateDoc(f.doc(f.getFirestore(app), "produtos", p.id), { [campo]: v, atualizadoEm: f.serverTimestamp() });
  return v;
}
export async function excluirProduto(p) {
  if (modoDemo) { const d = demoLer(); d.produtos = d.produtos.filter(x => x.id !== p.id); demoGravar(d); return; }
  const f = await base(true), db = f.getFirestore(app), lote = f.writeBatch(db);
  lote.delete(f.doc(db, "produtos", p.id)); lote.delete(f.doc(db, "fotos", p.id));
  await lote.commit();
}
export async function salvarLoja(loja) {
  const limpo = {}; for (const [k, v] of Object.entries(loja)) limpo[k] = String(v || "").trim().slice(0, 300);
  if (modoDemo) { const d = demoLer(); d.loja = limpo; demoGravar(d); return; }
  const f = await base(true);
  await f.setDoc(f.doc(f.getFirestore(app), "config", "loja"), limpo);
}
export async function lerNewsletter() {
  if (modoDemo) return [...demoLer().news].reverse();
  const f = await base(true);
  const snap = await f.getDocs(f.collection(f.getFirestore(app), "newsletter"));
  return snap.docs.map(d => ({ id: d.id, email: d.data().email, criadoEm: tempo(d.data().criadoEm) })).sort((a, b) => b.criadoEm - a.criadoEm);
}
export async function excluirEmail(n) {
  if (modoDemo) { const d = demoLer(); d.news = d.news.filter(x => x.email !== n.email); demoGravar(d); return; }
  const f = await base(true); await f.deleteDoc(f.doc(f.getFirestore(app), "newsletter", n.id));
}

export const reais = v => (+v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
