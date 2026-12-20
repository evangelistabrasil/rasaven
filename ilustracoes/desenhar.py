# Ilustrações originais da Rasaven (sem fotos de terceiros, sem pessoas).
# Gera PNGs; depois convertidos para WebP. Made by Evangelista PS
import math, sys
import cairocffi as cairo

OURO = (0.72, 0.53, 0.18)
OURO_CLARO = (0.86, 0.72, 0.42)
OURO_ESC = (0.48, 0.34, 0.09)
CREME = (0.984, 0.965, 0.925)
AREIA = (0.957, 0.929, 0.882)
TINTA = (0.17, 0.13, 0.10)


def rgb(c, a=1):
    return (*c, a)


def fundo(cr, w, h, arco=True):
    g = cairo.LinearGradient(0, 0, 0, h)
    g.add_color_stop_rgb(0, 0.992, 0.980, 0.955)
    g.add_color_stop_rgb(1, 0.937, 0.898, 0.835)
    cr.set_source(g); cr.paint()
    if arco:
        # nicho em arco (lembra a arquitetura árabe)
        mx, top, lw = w / 2, h * 0.10, w * 0.64
        x0, x1, base = mx - lw / 2, mx + lw / 2, h * 0.80
        cr.new_path()
        cr.move_to(x0, base); cr.line_to(x0, top + lw * 0.5)
        cr.curve_to(x0, top + lw * 0.12, mx - lw * 0.08, top + lw * 0.04, mx, top)
        cr.curve_to(mx + lw * 0.08, top + lw * 0.04, x1, top + lw * 0.12, x1, top + lw * 0.5)
        cr.line_to(x1, base); cr.close_path()
        g = cairo.LinearGradient(0, top, 0, base)
        g.add_color_stop_rgb(0, 0.965, 0.935, 0.880)
        g.add_color_stop_rgb(1, 0.905, 0.855, 0.775)
        cr.set_source(g); cr.fill_preserve()
        cr.set_source_rgba(*OURO, 0.55); cr.set_line_width(3); cr.stroke()
    # piso
    cr.rectangle(0, h * 0.80, w, h * 0.20)
    g = cairo.LinearGradient(0, h * 0.8, 0, h)
    g.add_color_stop_rgb(0, 0.925, 0.878, 0.800)
    g.add_color_stop_rgb(1, 0.965, 0.935, 0.885)
    cr.set_source(g); cr.fill()
    cr.move_to(0, h * 0.80); cr.line_to(w, h * 0.80)
    cr.set_source_rgba(*OURO, 0.35); cr.set_line_width(2); cr.stroke()


def sombra(cr, cx, cy, rx, ry, a=0.28):
    cr.save()
    cr.translate(cx, cy); cr.scale(rx, ry)
    g = cairo.RadialGradient(0, 0, 0, 0, 0, 1)
    g.add_color_stop_rgba(0, 0.30, 0.22, 0.12, a)
    g.add_color_stop_rgba(1, 0.30, 0.22, 0.12, 0)
    cr.set_source(g); cr.arc(0, 0, 1, 0, 2 * math.pi); cr.fill()
    cr.restore()


def ouro_h(x0, x1):
    g = cairo.LinearGradient(x0, 0, x1, 0)
    g.add_color_stop_rgb(0, *OURO_ESC)
    g.add_color_stop_rgb(0.35, *OURO_CLARO)
    g.add_color_stop_rgb(0.55, 0.97, 0.88, 0.62)
    g.add_color_stop_rgb(0.8, *OURO)
    g.add_color_stop_rgb(1, *OURO_ESC)
    return g


def vidro(cr, x0, x1, liquido):
    g = cairo.LinearGradient(x0, 0, x1, 0)
    l = liquido
    g.add_color_stop_rgba(0, l[0] * 0.75, l[1] * 0.75, l[2] * 0.75, 0.95)
    g.add_color_stop_rgba(0.22, *l, 0.80)
    g.add_color_stop_rgba(0.30, 1, 1, 1, 0.75)
    g.add_color_stop_rgba(0.38, *l, 0.80)
    g.add_color_stop_rgba(0.85, l[0] * 0.85, l[1] * 0.85, l[2] * 0.85, 0.90)
    g.add_color_stop_rgba(1, l[0] * 0.6, l[1] * 0.6, l[2] * 0.6, 0.95)
    return g


def ret_arred(cr, x, y, w, h, r):
    cr.new_path()
    cr.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    cr.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    cr.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    cr.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    cr.close_path()


def brilho(cr, x, y, w, h):
    cr.rectangle(x, y, w, h)
    g = cairo.LinearGradient(x, 0, x + w, 0)
    g.add_color_stop_rgba(0, 1, 1, 1, 0)
    g.add_color_stop_rgba(0.5, 1, 1, 1, 0.55)
    g.add_color_stop_rgba(1, 1, 1, 1, 0)
    cr.set_source(g); cr.fill()


# ---------- frascos ----------
def frasco_quadrado(cr, cx, base, w, h, liquido, tampa_h):
    x0 = cx - w / 2
    sombra(cr, cx, base, w * 0.75, w * 0.10)
    ret_arred(cr, x0, base - h, w, h, w * 0.08)
    cr.set_source(vidro(cr, x0, x0 + w, liquido)); cr.fill_preserve()
    cr.set_source_rgba(*OURO_ESC, 0.35); cr.set_line_width(1.5); cr.stroke()
    brilho(cr, x0 + w * 0.12, base - h * 0.9, w * 0.08, h * 0.8)
    # gargalo
    nw = w * 0.30
    cr.rectangle(cx - nw / 2, base - h - w * 0.10, nw, w * 0.10)
    cr.set_source(ouro_h(cx - nw / 2, cx + nw / 2)); cr.fill()
    # tampa
    tw = w * 0.46
    ret_arred(cr, cx - tw / 2, base - h - w * 0.10 - tampa_h, tw, tampa_h, tw * 0.10)
    cr.set_source(ouro_h(cx - tw / 2, cx + tw / 2)); cr.fill()


def frasco_redondo(cr, cx, base, r, liquido):
    sombra(cr, cx, base, r * 1.05, r * 0.16)
    cy = base - r
    cr.arc(cx, cy, r, 0, 2 * math.pi)
    g = cairo.RadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.05, cx, cy, r)
    g.add_color_stop_rgba(0, 1, 1, 1, 0.9)
    g.add_color_stop_rgba(0.35, *liquido, 0.85)
    g.add_color_stop_rgba(1, liquido[0] * 0.6, liquido[1] * 0.6, liquido[2] * 0.6, 0.95)
    cr.set_source(g); cr.fill_preserve()
    cr.set_source_rgba(*OURO_ESC, 0.35); cr.set_line_width(1.5); cr.stroke()
    nw = r * 0.34
    cr.rectangle(cx - nw / 2, cy - r - r * 0.16, nw, r * 0.20)
    cr.set_source(ouro_h(cx - nw / 2, cx + nw / 2)); cr.fill()
    # tampa em gota
    top = cy - r - r * 0.16
    cr.new_path()
    cr.move_to(cx - r * 0.24, top)
    cr.curve_to(cx - r * 0.30, top - r * 0.35, cx - r * 0.05, top - r * 0.55, cx, top - r * 0.78)
    cr.curve_to(cx + r * 0.05, top - r * 0.55, cx + r * 0.30, top - r * 0.35, cx + r * 0.24, top)
    cr.close_path()
    cr.set_source(ouro_h(cx - r * 0.3, cx + r * 0.3)); cr.fill()


def frasco_attar(cr, cx, base, s, liquido):
    """Frasco de perfume árabe: corpo facetado, gargalo alto e tampa em cúpula."""
    sombra(cr, cx, base, s * 0.95, s * 0.13)
    # base dourada
    cr.new_path()
    cr.move_to(cx - s * 0.55, base); cr.line_to(cx + s * 0.55, base)
    cr.line_to(cx + s * 0.45, base - s * 0.12); cr.line_to(cx - s * 0.45, base - s * 0.12); cr.close_path()
    cr.set_source(ouro_h(cx - s * 0.55, cx + s * 0.55)); cr.fill()
    # corpo (losango alongado / facetado)
    b = base - s * 0.12
    cr.new_path()
    cr.move_to(cx - s * 0.42, b)
    cr.curve_to(cx - s * 0.80, b - s * 0.55, cx - s * 0.62, b - s * 1.05, cx - s * 0.16, b - s * 1.30)
    cr.line_to(cx + s * 0.16, b - s * 1.30)
    cr.curve_to(cx + s * 0.62, b - s * 1.05, cx + s * 0.80, b - s * 0.55, cx + s * 0.42, b)
    cr.close_path()
    cr.set_source(vidro(cr, cx - s * 0.75, cx + s * 0.75, liquido)); cr.fill_preserve()
    cr.set_source_rgba(*OURO_ESC, 0.5); cr.set_line_width(2); cr.stroke()
    # filigrana dourada no corpo
    cr.set_source_rgba(*OURO, 0.85); cr.set_line_width(max(2, s * 0.018))
    my = b - s * 0.62
    for k in (-1, 1):
        cr.new_path()
        cr.move_to(cx, my - s * 0.38)
        cr.curve_to(cx + k * s * 0.32, my - s * 0.20, cx + k * s * 0.32, my + s * 0.20, cx, my + s * 0.38)
        cr.stroke()
    cr.new_path(); cr.move_to(cx - s * 0.6, my); cr.line_to(cx + s * 0.6, my)
    cr.set_line_width(max(1.5, s * 0.012)); cr.stroke()
    cr.new_path()
    cr.move_to(cx, my - s * 0.12); cr.line_to(cx + s * 0.10, my); cr.line_to(cx, my + s * 0.12); cr.line_to(cx - s * 0.10, my); cr.close_path()
    cr.set_source(ouro_h(cx - s * 0.1, cx + s * 0.1)); cr.fill()
    brilho(cr, cx - s * 0.42, b - s * 1.05, s * 0.07, s * 0.80)
    # gargalo
    top = b - s * 1.30
    cr.rectangle(cx - s * 0.14, top - s * 0.30, s * 0.28, s * 0.30)
    cr.set_source(ouro_h(cx - s * 0.14, cx + s * 0.14)); cr.fill()
    for i in range(3):
        cr.rectangle(cx - s * 0.18, top - s * 0.06 - i * s * 0.10, s * 0.36, s * 0.035)
        cr.set_source(ouro_h(cx - s * 0.18, cx + s * 0.18)); cr.fill()
    # tampa em cúpula com ponta
    t = top - s * 0.30
    cr.new_path()
    cr.move_to(cx - s * 0.26, t)
    cr.curve_to(cx - s * 0.30, t - s * 0.30, cx - s * 0.08, t - s * 0.42, cx, t - s * 0.70)
    cr.curve_to(cx + s * 0.08, t - s * 0.42, cx + s * 0.30, t - s * 0.30, cx + s * 0.26, t)
    cr.close_path()
    cr.set_source(ouro_h(cx - s * 0.3, cx + s * 0.3)); cr.fill_preserve()
    cr.set_source_rgba(*OURO_ESC, 0.6); cr.set_line_width(1.5); cr.stroke()
    cr.arc(cx, t - s * 0.74, s * 0.05, 0, 2 * math.pi)
    cr.set_source(ouro_h(cx - s * 0.05, cx + s * 0.05)); cr.fill()


def pedestal(cr, cx, base, w, h):
    sombra(cr, cx, base, w * 0.62, h * 0.25, 0.25)
    cr.rectangle(cx - w / 2, base - h, w, h)
    g = cairo.LinearGradient(cx - w / 2, 0, cx + w / 2, 0)
    g.add_color_stop_rgb(0, 0.90, 0.85, 0.77)
    g.add_color_stop_rgb(0.45, 0.985, 0.97, 0.94)
    g.add_color_stop_rgb(1, 0.86, 0.80, 0.71)
    cr.set_source(g); cr.fill()
    cr.rectangle(cx - w / 2, base - h, w, 3); cr.set_source_rgba(*OURO, 0.7); cr.fill()
    return base - h


# ---------- moda ----------
def cabide(cr, cx, y, larg):
    cr.set_source(ouro_h(cx - larg / 2, cx + larg / 2)); cr.set_line_width(4)
    cr.new_path(); cr.arc(cx, y - 18, 10, math.pi, 2.2 * math.pi); cr.stroke()
    cr.new_path(); cr.move_to(cx, y - 8); cr.line_to(cx - larg / 2, y + 26); cr.line_to(cx + larg / 2, y + 26); cr.close_path()
    cr.set_line_width(4); cr.stroke()


def tecido(cr, x0, x1, cor):
    g = cairo.LinearGradient(x0, 0, x1, 0)
    c = cor
    g.add_color_stop_rgb(0, c[0] * 0.80, c[1] * 0.80, c[2] * 0.80)
    g.add_color_stop_rgb(0.25, *c)
    g.add_color_stop_rgb(0.45, min(1, c[0] * 1.06), min(1, c[1] * 1.06), min(1, c[2] * 1.06))
    g.add_color_stop_rgb(0.75, c[0] * 0.93, c[1] * 0.93, c[2] * 0.93)
    g.add_color_stop_rgb(1, c[0] * 0.78, c[1] * 0.78, c[2] * 0.78)
    return g


def vestido(cr, cx, y, s, cor):
    cabide(cr, cx, y, s * 0.9)
    y += 26
    cr.new_path()
    cr.move_to(cx - s * 0.32, y)
    cr.line_to(cx - s * 0.20, y + s * 0.70)           # cintura
    cr.curve_to(cx - s * 0.45, y + s * 1.30, cx - s * 0.60, y + s * 1.70, cx - s * 0.66, y + s * 2.05)
    cr.curve_to(cx - s * 0.2, y + s * 2.12, cx + s * 0.2, y + s * 2.12, cx + s * 0.66, y + s * 2.05)
    cr.curve_to(cx + s * 0.60, y + s * 1.70, cx + s * 0.45, y + s * 1.30, cx + s * 0.20, y + s * 0.70)
    cr.line_to(cx + s * 0.32, y)
    cr.curve_to(cx + s * 0.12, y + s * 0.18, cx - s * 0.12, y + s * 0.18, cx - s * 0.32, y)
    cr.close_path()
    cr.set_source(tecido(cr, cx - s * 0.66, cx + s * 0.66, cor)); cr.fill()
    # faixa na cintura
    cr.rectangle(cx - s * 0.22, y + s * 0.66, s * 0.44, s * 0.08)
    cr.set_source(ouro_h(cx - s * 0.22, cx + s * 0.22)); cr.fill()
    # pregas
    cr.set_source_rgba(0, 0, 0, 0.08); cr.set_line_width(3)
    for k in (-0.3, 0, 0.3):
        cr.new_path(); cr.move_to(cx + k * s * 0.4, y + s * 0.80); cr.line_to(cx + k * s * 1.4, y + s * 2.0); cr.stroke()


def blazer(cr, cx, y, s, cor):
    cabide(cr, cx, y, s * 0.95)
    y += 26
    cr.new_path()
    cr.move_to(cx - s * 0.48, y)
    cr.line_to(cx - s * 0.62, y + s * 1.45)  # manga/lado
    cr.line_to(cx - s * 0.50, y + s * 1.48)
    cr.line_to(cx - s * 0.46, y + s * 1.62)
    cr.line_to(cx + s * 0.46, y + s * 1.62)
    cr.line_to(cx + s * 0.50, y + s * 1.48)
    cr.line_to(cx + s * 0.62, y + s * 1.45)
    cr.line_to(cx + s * 0.48, y)
    cr.curve_to(cx + s * 0.2, y + s * 0.08, cx - s * 0.2, y + s * 0.08, cx - s * 0.48, y)
    cr.close_path()
    cr.set_source(tecido(cr, cx - s * 0.62, cx + s * 0.62, cor)); cr.fill()
    # lapelas
    escuro = (cor[0] * 0.82, cor[1] * 0.82, cor[2] * 0.82)
    for k in (-1, 1):
        cr.new_path()
        cr.move_to(cx + k * s * 0.16, y + s * 0.04)
        cr.line_to(cx + k * s * 0.30, y + s * 0.30)
        cr.line_to(cx + k * s * 0.20, y + s * 0.36)
        cr.line_to(cx, y + s * 0.80)
        cr.close_path()
        cr.set_source_rgb(*escuro); cr.fill()
    cr.new_path(); cr.move_to(cx, y + s * 0.80); cr.line_to(cx, y + s * 1.62)
    cr.set_source_rgba(0, 0, 0, 0.15); cr.set_line_width(2); cr.stroke()
    for i in range(2):
        cr.arc(cx + s * 0.06, y + s * (0.95 + i * 0.25), s * 0.03, 0, 2 * math.pi)
        cr.set_source(ouro_h(cx, cx + s * 0.1)); cr.fill()


def blusa(cr, cx, y, s, cor):
    cabide(cr, cx, y, s * 0.9)
    y += 26
    cr.new_path()
    cr.move_to(cx - s * 0.45, y)
    cr.line_to(cx - s * 0.78, y + s * 0.55)
    cr.line_to(cx - s * 0.58, y + s * 0.68)
    cr.line_to(cx - s * 0.40, y + s * 0.42)
    cr.line_to(cx - s * 0.42, y + s * 1.25)
    cr.curve_to(cx - s * 0.15, y + s * 1.32, cx + s * 0.15, y + s * 1.32, cx + s * 0.42, y + s * 1.25)
    cr.line_to(cx + s * 0.40, y + s * 0.42)
    cr.line_to(cx + s * 0.58, y + s * 0.68)
    cr.line_to(cx + s * 0.78, y + s * 0.55)
    cr.line_to(cx + s * 0.45, y)
    cr.curve_to(cx + s * 0.18, y + s * 0.22, cx - s * 0.18, y + s * 0.22, cx - s * 0.45, y)
    cr.close_path()
    cr.set_source(tecido(cr, cx - s * 0.78, cx + s * 0.78, cor)); cr.fill()


def arara(cr, w, h):
    y = h * 0.20
    x0, x1 = w * 0.10, w * 0.90
    for x in (x0, x1):
        cr.rectangle(x - 5, y, 10, h * 0.80 - y)
        cr.set_source(ouro_h(x - 5, x + 5)); cr.fill()
        cr.rectangle(x - 34, h * 0.80 - 8, 68, 8)
        cr.set_source(ouro_h(x - 34, x + 34)); cr.fill()
    cr.rectangle(x0 - 5, y - 5, x1 - x0 + 10, 10)
    g = cairo.LinearGradient(0, y - 5, 0, y + 5)
    g.add_color_stop_rgb(0, *OURO_CLARO); g.add_color_stop_rgb(0.5, 0.97, 0.88, 0.62); g.add_color_stop_rgb(1, *OURO_ESC)
    cr.set_source(g); cr.fill()
    return y


# ---------- calçado ----------
def scarpin(cr, cx, base, s, cor):
    """Scarpin de salto fino, visto de lado, bico à direita."""
    ox = cx - 0.08 * s
    P = lambda x, y: (ox + x * s, base + y * s)
    sombra(cr, cx, base, s * 1.0, s * 0.06, 0.32)
    # salto
    cr.new_path()
    cr.move_to(*P(-0.80, -0.60)); cr.line_to(*P(-0.63, -0.53))
    cr.curve_to(*P(-0.66, -0.30), *P(-0.69, -0.10), *P(-0.70, 0))
    cr.line_to(*P(-0.735, 0))
    cr.curve_to(*P(-0.74, -0.20), *P(-0.77, -0.45), *P(-0.80, -0.60))
    cr.close_path()
    a, b = P(-0.80, 0), P(-0.63, 0)
    cr.set_source(ouro_h(a[0], b[0])); cr.fill()
    # corpo do sapato
    cr.new_path()
    cr.move_to(*P(-0.80, -0.60))
    cr.curve_to(*P(-0.83, -0.66), *P(-0.85, -0.74), *P(-0.84, -0.80))
    cr.curve_to(*P(-0.70, -0.82), *P(-0.30, -0.33), *P(0.05, -0.30))
    cr.curve_to(*P(0.40, -0.30), *P(0.80, -0.20), *P(0.95, -0.10))
    cr.curve_to(*P(1.03, -0.06), *P(1.03, -0.005), *P(0.96, 0))
    cr.line_to(*P(0.30, 0))
    cr.curve_to(*P(0.00, 0.0), *P(-0.40, -0.47), *P(-0.63, -0.53))
    cr.close_path()
    y0 = P(0, -0.8)[1]
    g = cairo.LinearGradient(0, y0, 0, base)
    g.add_color_stop_rgb(0, min(1, cor[0] * 1.06), min(1, cor[1] * 1.06), min(1, cor[2] * 1.06))
    g.add_color_stop_rgb(0.65, *cor)
    g.add_color_stop_rgb(1, cor[0] * 0.80, cor[1] * 0.80, cor[2] * 0.80)
    cr.set_source(g); cr.fill_preserve()
    cr.set_source_rgba(0.35, 0.25, 0.15, 0.30); cr.set_line_width(1.5); cr.stroke()
    # palmilha visível pela abertura
    cr.new_path()
    cr.move_to(*P(-0.84, -0.80))
    cr.curve_to(*P(-0.70, -0.82), *P(-0.30, -0.33), *P(0.05, -0.30))
    cr.curve_to(*P(-0.25, -0.32), *P(-0.60, -0.56), *P(-0.80, -0.72))
    cr.close_path()
    cr.set_source_rgb(cor[0] * 0.82, cor[1] * 0.74, cor[2] * 0.66); cr.fill()
    # sola dourada
    cr.new_path()
    cr.move_to(*P(0.96, 0)); cr.line_to(*P(0.30, 0))
    cr.curve_to(*P(0.00, 0.0), *P(-0.40, -0.47), *P(-0.63, -0.53))
    cr.set_source(ouro_h(P(-0.7, 0)[0], P(1, 0)[0])); cr.set_line_width(max(3, s * 0.018)); cr.stroke()
    # brilho na gáspea
    cr.new_path()
    cr.move_to(*P(0.15, -0.25)); cr.curve_to(*P(0.45, -0.25), *P(0.75, -0.17), *P(0.90, -0.09))
    cr.set_source_rgba(1, 1, 1, 0.45); cr.set_line_width(s * 0.02); cr.stroke()


def salvar(sup, nome):
    sup.write_to_png(nome)


def cat_perfumes(w=800, h=980):
    sup = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h); cr = cairo.Context(sup)
    fundo(cr, w, h)
    topo = pedestal(cr, w / 2, h * 0.80, w * 0.70, h * 0.07)
    frasco_redondo(cr, w * 0.27, topo, w * 0.11, (0.93, 0.70, 0.62))
    frasco_attar(cr, w * 0.52, topo, w * 0.20, (0.80, 0.46, 0.16))
    frasco_quadrado(cr, w * 0.77, topo, w * 0.17, h * 0.17, (0.96, 0.88, 0.70), h * 0.07)
    salvar(sup, "cat-perfumes.png")


def cat_moda(w=800, h=980):
    sup = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h); cr = cairo.Context(sup)
    fundo(cr, w, h, arco=False)
    y = arara(cr, w, h)
    blusa(cr, w * 0.25, y + 22, w * 0.20, (0.95, 0.91, 0.84))
    vestido(cr, w * 0.50, y + 22, w * 0.22, (0.74, 0.47, 0.40))
    blazer(cr, w * 0.75, y + 22, w * 0.21, (0.78, 0.66, 0.50))
    salvar(sup, "cat-moda.png")


def cat_calcados(w=800, h=980):
    sup = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h); cr = cairo.Context(sup)
    fundo(cr, w, h)
    topo = pedestal(cr, w / 2, h * 0.80, w * 0.76, h * 0.07)
    scarpin(cr, w * 0.50, topo, w * 0.36, (0.89, 0.76, 0.64))
    salvar(sup, "cat-calcados.png")


def banner(w=960, h=720):
    sup = cairo.ImageSurface(cairo.FORMAT_RGB24, w, h); cr = cairo.Context(sup)
    fundo(cr, w, h)
    topo = pedestal(cr, w / 2, h * 0.86, w * 0.46, h * 0.08)
    frasco_attar(cr, w * 0.50, topo, h * 0.26, (0.62, 0.22, 0.14))
    salvar(sup, "banner-perfumaria.png")


if __name__ == "__main__":
    cat_perfumes(); cat_moda(); cat_calcados(); banner()
    print("ok")
