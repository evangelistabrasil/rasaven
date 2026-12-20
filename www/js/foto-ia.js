// Rasaven — IA das fotos: tudo roda no navegador da dona (nada vai para servidor de terceiros).
// Tira o fundo, acerta luz e cor sem mudar a cor do produto, enquadra, dá nitidez e deixa leve.
// Made by Evangelista PS

export const TAM = 1200;          // foto final: 1200 × 1200
const MAX_ENTRADA = 1600;         // fotos maiores são reduzidas antes de tratar

let remover = null;
// pré-carrega a IA de tirar fundo (na primeira vez baixa o modelo, uns 80 MB; depois fica guardado no navegador)
async function carregarRemovedor() {
  if (!remover) remover = await import("../vendor/remover-fundo/index.js");
  return remover;
}
const opcoesIA = progresso => {
  const o = { model: "medium", output: { format: "image/png", quality: 1 },
    progress: (chave, atual, total) => { if (progresso && total) progresso(Math.round(atual / total * 100), chave); } };
  if (window.RASAVEN_IA_PATH) o.publicPath = window.RASAVEN_IA_PATH;   // só para testes locais
  return o;
};

const tela = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const paraBlob = (c, tipo, q) => new Promise(ok => c.toBlob(ok, tipo, q));
// deixa a foto leve: o Firestore aceita até 1 MB por registro, então a foto grande fica abaixo de ~600 KB
const LIMITE = 600 * 1024;
async function exportar(c, q0 = 0.86) {
  for (const q of [q0, 0.78, 0.68, 0.56]) {
    let b = await paraBlob(c, "image/webp", q);
    if (!b || b.type !== "image/webp") b = await paraBlob(c, "image/jpeg", q + 0.04);   // navegadores sem WebP
    if (b.size <= LIMITE) return b;
  }
  const menor = tela(Math.round(c.width * 0.75), Math.round(c.height * 0.75));   // último recurso: reduz o tamanho
  const x = menor.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, menor.width, menor.height);
  return exportar(menor, 0.7);
}
// miniatura para a vitrine (480 px): deixa a página carregar rápido no celular
export async function miniatura(c) {
  const k = Math.min(1, 480 / Math.max(c.width, c.height)), m = tela(Math.round(c.width * k), Math.round(c.height * k)), x = m.getContext("2d");
  x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, m.width, m.height);
  return exportar(m, 0.8);
}

// abre a foto já na posição certa (fotos de celular vêm "deitadas" no EXIF) e reduz se for enorme
export async function abrirFoto(arquivo) {
  let bmp;
  try { bmp = await createImageBitmap(arquivo, { imageOrientation: "from-image" }); }
  catch (e) {
    const url = URL.createObjectURL(arquivo);
    bmp = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error("Não consegui abrir esta foto. Use JPG, PNG ou WebP.")); i.src = url; });
  }
  const w = bmp.width, h = bmp.height, k = Math.min(1, MAX_ENTRADA / Math.max(w, h));
  const c = tela(Math.round(w * k), Math.round(h * k)), x = c.getContext("2d");
  x.imageSmoothingQuality = "high"; x.drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

// ---------- luz e cor (suave, para não trocar a cor real do produto) ----------
function ajustarLuzCor(c, comFundoTransparente) {
  const x = c.getContext("2d", { willReadFrequently: true }), img = x.getImageData(0, 0, c.width, c.height), d = img.data;
  const hist = new Uint32Array(256); let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (comFundoTransparente && d[i + 3] < 128) continue;
    const l = (d[i] * 54 + d[i + 1] * 183 + d[i + 2] * 19) >> 8;
    hist[l]++; n++;
  }
  if (n < 100) return;
  const pct = p => { let a = 0; const alvo = n * p; for (let v = 0; v < 256; v++) { a += hist[v]; if (a >= alvo) return v; } return 255; };
  // (sem balanço de branco automático: ele mudava a cor real de produtos nude, âmbar e dourados)
  // 1) níveis: estica o contraste entre o mais escuro e o mais claro (70% do caminho)
  const lo = pct(0.005), hi = pct(0.995), s = 0.7;
  const loN = lo * (1 - s), hiN = hi + (255 - hi) * s, esc = hi > lo + 10 ? (hiN - loN) / (hi - lo) : 1;
  // 2) foto escura: clareia os meios-tons
  const media = ((pct(0.5) - lo) * esc + loN) / 255;
  const gama = media < 0.42 ? Math.max(0.72, Math.log(0.5) / Math.log(Math.max(0.05, media))) : 1;
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) { const t = Math.min(1, Math.max(0, ((v - lo) * esc + loN) / 255)); lut[v] = Math.round(255 * Math.pow(t, gama)); }
  const sat = 1.03;
  for (let i = 0; i < d.length; i += 4) {
    if (comFundoTransparente && d[i + 3] === 0) continue;
    let r = lut[d[i]], g = lut[d[i + 1]], b = lut[d[i + 2]];
    const l = (r * 54 + g * 183 + b * 19) >> 8;
    d[i] = l + (r - l) * sat; d[i + 1] = l + (g - l) * sat; d[i + 2] = l + (b - l) * sat;
  }
  x.putImageData(img, 0, 0);
}

// ---------- nitidez (máscara de nitidez leve) ----------
function nitidez(c, forca = 0.45) {
  const x = c.getContext("2d", { willReadFrequently: true }), w = c.width, h = c.height;
  const borr = tela(w, h), bx = borr.getContext("2d", { willReadFrequently: true });
  if (typeof bx.filter !== "string") return;   // navegador sem filtro de desfoque: fica sem nitidez extra
  bx.filter = "blur(1.2px)"; bx.drawImage(c, 0, 0);
  const a = x.getImageData(0, 0, w, h), b = bx.getImageData(0, 0, w, h).data, d = a.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = d[i] + (d[i] - b[i]) * forca; d[i + 1] = d[i + 1] + (d[i + 1] - b[i + 1]) * forca; d[i + 2] = d[i + 2] + (d[i + 2] - b[i + 2]) * forca;
  }
  x.putImageData(a, 0, 0);
}

// caixa do produto (onde a imagem recortada não é transparente)
function caixa(c) {
  const x = c.getContext("2d", { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height).data, w = c.width;
  let x0 = w, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let xx = 0; xx < w; xx++) if (d[(y * w + xx) * 4 + 3] > 24) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

// foto "original": só enquadra em quadrado e deixa leve, sem mexer em nada
export async function versaoOriginal(entrada) {
  const s = Math.min(entrada.width, entrada.height), out = tela(Math.min(TAM, s), Math.min(TAM, s)), x = out.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.drawImage(entrada, (entrada.width - s) / 2, (entrada.height - s) / 2, s, s, 0, 0, out.width, out.height);
  return { canvas: out, blob: await exportar(out) };
}

/**
 * Trata a foto do produto.
 * opcoes: { tirarFundo: true, fundo: "#FFFFFF", sombra: true, luz: true, nitidez: true }
 * progresso(pct, etapa) recebe mensagens para mostrar na tela.
 */
export async function tratarFoto(entrada, opcoes = {}, progresso = () => {}) {
  const o = { tirarFundo: true, fundo: "#FFFFFF", sombra: true, luz: true, nitidez: true, ...opcoes };
  let prod = entrada, temAlfa = false;
  if (o.tirarFundo) {
    progresso(0, "Preparando a IA…");
    const ia = await carregarRemovedor();
    const png = await paraBlob(entrada, "image/png");
    const sem = await ia.removeBackground(png, opcoesIA((p, chave) => progresso(p, /fetch/.test(chave) ? "Baixando a IA (só na primeira vez)…" : "Tirando o fundo…")));
    progresso(100, "Tirando o fundo…");
    const bmp = await createImageBitmap(sem);
    prod = tela(bmp.width, bmp.height); prod.getContext("2d").drawImage(bmp, 0, 0); temAlfa = true;
  }
  progresso(100, "Acertando luz, cor e enquadramento…");
  await new Promise(r => setTimeout(r, 30));
  if (o.luz) ajustarLuzCor(prod, temAlfa);

  const out = tela(TAM, TAM), x = out.getContext("2d");
  x.imageSmoothingQuality = "high";
  if (temAlfa) {
    const cx = caixa(prod) || { x: 0, y: 0, w: prod.width, h: prod.height };
    x.fillStyle = o.fundo; x.fillRect(0, 0, TAM, TAM);
    const area = TAM * 0.8, k = Math.min(area / cx.w, area / cx.h);
    const w = cx.w * k, h = cx.h * k, px = (TAM - w) / 2, py = (TAM - h) / 2 + TAM * 0.02;
    if (o.sombra) {   // sombra suave embaixo do produto, como em foto de estúdio
      const rx = w * 0.42, ry = Math.max(10, TAM * 0.03);
      x.save(); x.translate(TAM / 2, py + h - ry * 0.25); x.scale(1, ry / rx);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, "rgba(43,34,25,0.28)"); g.addColorStop(0.55, "rgba(43,34,25,0.12)"); g.addColorStop(1, "rgba(43,34,25,0)");
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, Math.PI * 2); x.fill(); x.restore();
    }
    x.drawImage(prod, cx.x, cx.y, cx.w, cx.h, px, py, w, h);
  } else {
    const s = Math.min(prod.width, prod.height);
    x.drawImage(prod, (prod.width - s) / 2, (prod.height - s) / 2, s, s, 0, 0, TAM, TAM);
  }
  if (o.nitidez) nitidez(out);
  progresso(100, "Pronto!");
  return { canvas: out, blob: await exportar(out) };
}

export async function preCarregarIA() { try { const ia = await carregarRemovedor(); if (ia.preload) await ia.preload(opcoesIA()); } catch (e) {} }
