#!/usr/bin/env python3
"""Gera as 3 propostas de logo da Batata Construções e a marca/previa.html.

Uso:  python3 scripts/gerar-logos.py
Sem dependências. Todo o letreiro é desenhado com traços próprios (sem fonte
embutida), então os SVGs ficam idênticos em qualquer aparelho.
Para trocar o logo ativo do site/app, mude ATIVA e rode de novo.
"""
import base64
import math
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MARCA = RAIZ / "marca"
ATIVA = 1  # proposta usada em logo-ativo.svg / icone-ativo.svg

GRAFITE, BATATA, TIJOLO, CIMENTO, BRANCO = "#1F2328", "#E8A33D", "#A8401F", "#EEEAE3", "#FFFFFF"

# ---------------------------------------------------------------- letreiro
# Linha central de cada letra numa caixa de altura 100 (y para baixo): (largura, path)
LETRAS = {
    "A": (70, "M0 100V35A35 35 0 0 1 70 35V100M0 62H70"),
    "B": (66, "M0 100V0H38A24 24 0 0 1 38 48H0M0 48H40A26 26 0 0 1 40 100H0"),
    "T": (70, "M0 0H70M35 0V100"),
    "C": (71, "M70.64 17.86A40 50 0 1 0 70.64 82.14"),
    "O": (80, "M40 0A40 50 0 0 0 40 100A40 50 0 0 0 40 0Z"),
    "N": (70, "M0 100V0L70 100V0"),
    "S": (66, "M60.7 12.5A32 25 0 0 0 33 0A32 25 0 0 0 33 50A33 25 0 0 1 33 100A33 25 0 0 1 4.4 87.5"),
    "R": (66, "M0 100V0H38A24 25 0 0 1 38 50H0M32 50L66 100"),
    "U": (70, "M0 0V65A35 35 0 0 0 70 65V0"),
    "E": (60, "M60 0H0V100H60M0 50H50"),
}
LETRAS["Ç"] = (71, LETRAS["C"][1] + "M40 100V109H48V120H34")
LETRAS["Õ"] = (80, LETRAS["O"][1] + "M16 -16Q28 -28 40 -16T64 -16")
ESPACO = 40


def _soma(s):
    return sum(ESPACO if ch == " " else LETRAS[ch][0] for ch in s)


def largura_texto(s, altura, traco, vao):
    k = (altura - traco) / 100
    return _soma(s) * k + (len(s) - 1) * (vao + traco) + traco


def vao_para(s, altura, traco, alvo):
    """Vão entre letras para o texto ocupar exatamente `alvo` de largura."""
    k = (altura - traco) / 100
    return (alvo - traco - _soma(s) * k) / (len(s) - 1) - traco


def texto(s, x, y, altura, traco, cor, vao):
    """Letreiro com caixa visual começando em (x, y) e altura de maiúscula `altura`."""
    k = (altura - traco) / 100
    passo = (vao + traco) / k
    partes, cx = [], 0.0
    for ch in s:
        if ch != " ":
            partes.append(f'<path transform="translate({cx:.2f} 0)" d="{LETRAS[ch][1]}"/>')
            cx += LETRAS[ch][0] + passo
        else:
            cx += ESPACO + passo
    return (f'<g transform="translate({x + traco / 2:.2f} {y + traco / 2:.2f}) scale({k:.5f})" '
            f'fill="none" stroke="{cor}" stroke-width="{traco / k:.2f}" stroke-linecap="square" '
            f'stroke-linejoin="miter" stroke-miterlimit="2">{"".join(partes)}</g>')


def circ(cx, cy, r):
    return f"M{cx - r} {cy}a{r} {r} 0 1 0 {2 * r} 0a{r} {r} 0 1 0 {-2 * r} 0Z"


# ---------------------------------------------------------------- ícones (caixa 100x100)
_uid = [0]


def novo_id(prefixo):
    _uid[0] += 1
    return f"{prefixo}{_uid[0]}"


def icone_p1(c):
    """Batata de capacete: a batata (o apelido) com capacete de obra. Frisos e manchas vazados."""
    cupula = "M24 40C24 24 36 13 50 13C64 13 76 24 76 40Z" + "M46 16h8v24h-8Z"
    aba = "M16.5 38h67a4.5 4.5 0 0 1 0 9h-67a4.5 4.5 0 0 1 0-9Z"
    batata = ("M22 56C16 70 20 88 40 92C58 96 82 92 86 74C89 61 84 52 72 51L32 51C27 51 24 53 22 56Z"
              + circ(38, 68, 3.6) + circ(62, 79, 3) + circ(70, 63, 2.6))
    return (f'<path fill="{c["a"]}" fill-rule="evenodd" d="{cupula}"/>'
            f'<path fill="{c["a"]}" d="{aba}"/>'
            f'<path fill="{c["b"]}" fill-rule="evenodd" d="{batata}"/>')


def icone_p2(c, quadrado=True):
    """B de ladrilho: um B assentado como piso, com as juntas de rejunte vazadas."""
    mid = novo_id("rejunte")
    altura, traco = 62, 14
    k = (altura - traco) / 100
    larg = LETRAS["B"][0] * k + traco
    x0, y0 = 50 - larg / 2, 50 - altura / 2
    juntas = "M56 10V90M10 35H90M10 66H90"
    out = []
    if quadrado:
        out.append(f'<rect width="100" height="100" rx="18" fill="{c["q"]}"/>')
    out.append(f'<mask id="{mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">'
               f'<rect width="100" height="100" fill="#fff"/>'
               f'<path d="{juntas}" stroke="#000" stroke-width="3.4"/></mask>')
    out.append(f'<g mask="url(#{mid})">{texto("B", x0, y0, altura, traco, c["b"], 0)}</g>')
    return "".join(out)


def icone_p3(c):
    """Prumo: precisão de obra. Anel + linha + peso do prumo."""
    return (f'<circle cx="50" cy="50" r="43" fill="none" stroke="{c["a"]}" stroke-width="8"/>'
            f'<path d="M50 11V35" stroke="{c["a"]}" stroke-width="3.5"/>'
            f'<rect x="41" y="35" width="18" height="7" rx="1.5" fill="{c["b"]}"/>'
            f'<path d="M37 45H63V53L50 84L37 53Z" fill="{c["b"]}"/>')


# ---------------------------------------------------------------- variações de cor
def cores(prop, variante, mono=GRAFITE):
    if variante == "mono":
        m = mono
        return dict(a=m, b=m, q=m, t1=m, t2=m, d=m)
    neg = variante == "neg"
    base = dict(t1=CIMENTO if neg else GRAFITE, t2=BATATA if neg else TIJOLO)
    if prop == 1:
        base.update(a=CIMENTO if neg else GRAFITE, b=BATATA, d=BATATA)
    elif prop == 2:
        base.update(q=BATATA if neg else GRAFITE, b=GRAFITE if neg else BATATA, d=BATATA)
    else:
        base.update(a=CIMENTO if neg else GRAFITE, b=BATATA if neg else TIJOLO, d=BATATA if neg else TIJOLO)
    return base


def icone(prop, c, mono=False):
    if prop == 1:
        return icone_p1(c)
    if prop == 2:
        return icone_p2(c, quadrado=not mono)
    return icone_p3(c)


# ---------------------------------------------------------------- letreiro + detalhe de cada proposta
T1 = dict(s="BATATA", altura=46, traco=12, vao=6)
T2 = dict(s="CONSTRUÇÕES", altura=13, traco=2.4)


def letreiro(prop, c, x, y):
    """Devolve (svg, largura, altura) do bloco de texto com o topo em (x, y)."""
    W = largura_texto(T1["s"], T1["altura"], T1["traco"], T1["vao"])
    out = [texto(T1["s"], x, y, T1["altura"], T1["traco"], c["t1"], T1["vao"])]
    yy = y + T1["altura"]
    if prop == 2:  # fileira de ladrilhos
        yy += 7
        n, g = 12, 3
        lw = (W - (n - 1) * g) / n
        out += [f'<rect x="{x + i * (lw + g):.2f}" y="{yy:.2f}" width="{lw:.2f}" height="5" fill="{c["d"]}"/>'
                for i in range(n)]
        yy += 5 + 8
    elif prop == 3:  # régua de nível com a bolha no centro
        yy += 9
        cx = x + W / 2
        out.append(f'<path d="M{x:.2f} {yy + 3.5:.2f}H{cx - 13:.2f}M{cx + 13:.2f} {yy + 3.5:.2f}H{x + W:.2f}" '
                   f'stroke="{c["d"]}" stroke-width="1.6"/>')
        out.append(f'<rect x="{cx - 11:.2f}" y="{yy:.2f}" width="22" height="7" rx="3.5" fill="none" '
                   f'stroke="{c["d"]}" stroke-width="1.6"/><circle cx="{cx:.2f}" cy="{yy + 3.5:.2f}" r="1.8" fill="{c["d"]}"/>')
        yy += 7 + 9
    else:
        yy += 11
    vao2 = vao_para(T2["s"], T2["altura"], T2["traco"], W)
    out.append(texto(T2["s"], x, yy, T2["altura"], T2["traco"], c["t2"], vao2))
    return "".join(out), W, yy + T2["altura"] - y


def svg(vb_w, vb_h, corpo, titulo, pad=8, fundo=None):
    w, h = vb_w + 2 * pad, vb_h + 2 * pad
    bg = f'<rect x="{-pad}" y="{-pad}" width="{w}" height="{h}" fill="{fundo}"/>' if fundo else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {w:.2f} {h:.2f}" '
            f'width="{w:.0f}" height="{h:.0f}" role="img" aria-label="{titulo}"><title>{titulo}</title>{bg}{corpo}</svg>')


def horizontal(prop, variante, mono=GRAFITE, fundo=None):
    c = cores(prop, variante, mono)
    _, W, h = letreiro(prop, c, 0, 0)
    corpo_txt, _, _ = letreiro(prop, c, 122, (100 - h) / 2)
    return svg(122 + W, 100, icone(prop, c, variante == "mono") + corpo_txt,
               "Batata Construções", fundo=fundo)


def vertical(prop, variante, mono=GRAFITE):
    c = cores(prop, variante, mono)
    _, W, h = letreiro(prop, c, 0, 0)
    L = max(W, 100)
    corpo_txt, _, _ = letreiro(prop, c, (L - W) / 2, 120)
    corpo = f'<g transform="translate({(L - 100) / 2:.2f} 0)">{icone(prop, c, variante == "mono")}</g>' + corpo_txt
    return svg(L, 120 + h, corpo, "Batata Construções")


def quadrado(prop, variante="cor", mono=GRAFITE):
    """Ícone quadrado 512x512 (avatar do Instagram / app). O desenho fica dentro do círculo de recorte."""
    c = cores(prop, variante, mono)
    if variante == "mono":
        fundo, escala, ic = None, 3.6, icone(prop, c, True)
    elif prop == 2:
        fundo, escala, ic = GRAFITE, 4.6, icone_p2(c, quadrado=False)
    else:
        fundo, escala, ic = CIMENTO, 3.4, icone(prop, c)
    off = (512 - 100 * escala) / 2
    bg = f'<rect width="512" height="512" fill="{fundo}"/>' if fundo else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" '
            f'role="img" aria-label="Batata Construções"><title>Batata Construções</title>{bg}'
            f'<g transform="translate({off:.2f} {off:.2f}) scale({escala})">{ic}</g></svg>')


# ---------------------------------------------------------------- contraste (WCAG)
def _lum(hexa):
    r, g, b = (int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda v: v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contraste(a, b):
    la, lb = sorted((_lum(a), _lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


# ---------------------------------------------------------------- prévia
CONCEITOS = {
    1: ("Batata de capacete",
        "O apelido virou símbolo: uma batata com capacete de obra. Simpático sem ser infantil, "
        "fácil de lembrar e reconhecível no avatar redondo."),
    2: ("B de ladrilho",
        "Um B assentado como piso, com as juntas de rejunte vazadas, e uma fileira de ladrilhos no letreiro. "
        "Fala direto da especialidade (pisos) e é o mais \"sério\" dos três."),
    3: ("Prumo",
        "O prumo e a régua de nível: precisão e serviço bem feito. O mais clássico de obra; "
        "funciona muito bem como carimbo em uma cor."),
}


def uri(s):
    return "data:image/svg+xml;base64," + base64.b64encode(s.encode()).decode()


def previa():
    cards = []
    for p in (1, 2, 3):
        nome, desc = CONCEITOS[p]
        q = uri(quadrado(p))
        cards.append(f"""
<section class="card" id="proposta-{p}">
  <h2><span>Proposta {p}</span> {nome}</h2>
  <p class="desc">{desc}</p>
  <div class="amostra claro"><img src="{uri(horizontal(p, 'cor'))}" alt="Proposta {p}, horizontal"></div>
  <div class="amostra escuro"><img src="{uri(horizontal(p, 'neg'))}" alt="Proposta {p}, horizontal sobre fundo escuro"></div>
  <div class="linha">
    <div class="amostra branco vert"><img src="{uri(vertical(p, 'cor'))}" alt="Proposta {p}, vertical"></div>
    <div class="amostra branco icones">
      <img class="avatar" src="{q}" alt="Avatar do Instagram" width="112" height="112">
      <img class="avatar" src="{q}" alt="" width="48" height="48">
      <img src="{q}" alt="" width="32" height="32" title="favicon 32px">
      <img src="{q}" alt="" width="16" height="16" title="favicon 16px">
      <small>avatar · 48 · 32 · 16 px</small>
    </div>
  </div>
  <div class="linha">
    <div class="amostra branco"><img src="{uri(horizontal(p, 'mono'))}" alt="Proposta {p}, uma cor"><small>uma cor (adesivo, camiseta)</small></div>
    <div class="amostra papel"><img class="carimbo" src="{uri(horizontal(p, 'mono', mono=TIJOLO))}" alt="Proposta {p}, como carimbo"><small>carimbo no orçamento</small></div>
  </div>
  <p class="arquivos">Arquivos: <a href="proposta-{p}/horizontal.svg">horizontal</a> ·
    <a href="proposta-{p}/vertical.svg">vertical</a> · <a href="proposta-{p}/icone.svg">ícone</a> ·
    <a href="proposta-{p}/mono.svg">mono</a></p>
</section>""")

    paleta = [("Grafite", GRAFITE, "texto, logo, fundos escuros"),
              ("Batata", BATATA, "destaque, ícones"),
              ("Tijolo", TIJOLO, "botões e links"),
              ("Cimento", CIMENTO, "fundo"),
              ("Branco", BRANCO, "fundo de cartões")]
    sw = "".join(
        f'<li><span class="sw" style="background:{h}"></span><b>{n}</b> <code>{h}</code><br><small>{u}</small></li>'
        for n, h, u in paleta)
    notas = (f"Tijolo sobre cimento: {contraste(TIJOLO, CIMENTO):.1f}:1 · Grafite sobre cimento: "
             f"{contraste(GRAFITE, CIMENTO):.1f}:1 · Cimento sobre grafite: {contraste(CIMENTO, GRAFITE):.1f}:1 "
             f"(mínimo AA = 4,5:1)")

    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Batata Construções · Prévia dos logos</title>
<style>
{(MARCA / "tokens.css").read_text()}
</style>
<style>
  * {{ box-sizing: border-box; }}
  body {{ margin: 0; font-family: var(--fonte-texto); background: var(--cor-cimento); color: var(--cor-grafite); }}
  header, main {{ max-width: 1500px; margin: 0 auto; padding: 24px 16px; }}
  h1 {{ font-family: var(--fonte-titulo); font-size: 2.2rem; margin: 0 0 4px; }}
  h2 {{ font-family: var(--fonte-titulo); font-size: 1.6rem; margin: 0; }}
  h2 span {{ display: inline-block; background: var(--cor-grafite); color: var(--cor-batata); padding: 0 10px;
            border-radius: 4px; margin-right: 6px; }}
  .grade {{ display: grid; gap: 20px; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); }}
  .card {{ background: #fff; border-radius: 12px; padding: 18px; display: flex; flex-direction: column; gap: 12px;
          box-shadow: 0 1px 3px rgba(0,0,0,.08); }}
  .desc {{ margin: 0; line-height: 1.45; }}
  .amostra {{ border-radius: 8px; padding: 18px; display: flex; flex-direction: column; align-items: center;
             justify-content: center; gap: 8px; min-height: 120px; }}
  .amostra img {{ max-width: 100%; height: auto; }}
  .claro {{ background: var(--cor-cimento); }} .escuro {{ background: var(--cor-grafite); }}
  .branco {{ background: #fff; border: 1px solid #e3ded5; }}
  .papel {{ background: #fbf8f1; border: 1px solid #e3ded5; }}
  .carimbo {{ transform: rotate(-5deg); opacity: .85; width: 80%; }}
  .linha {{ display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }}
  .vert img {{ max-height: 190px; width: auto; }}
  .icones {{ flex-direction: row; flex-wrap: wrap; gap: 10px; }}
  .icones small {{ width: 100%; text-align: center; }}
  .avatar {{ border-radius: 50%; }}
  small {{ color: #5c5a55; }}
  .arquivos {{ margin: 0; font-size: .9rem; }}
  a {{ color: var(--cor-tijolo); }}
  .paleta {{ list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 16px; margin: 16px 0 6px; }}
  .sw {{ display: inline-block; width: 28px; height: 28px; border-radius: 6px; vertical-align: middle;
         border: 1px solid rgba(0,0,0,.15); margin-right: 6px; }}
  .fontes p {{ margin: 4px 0; }}
  .t {{ font-family: var(--fonte-titulo); font-weight: 700; font-size: 1.8rem; }}
  .aviso {{ background: var(--cor-grafite); color: var(--cor-cimento); padding: 12px 16px; border-radius: 8px; }}
</style>
</head>
<body>
<header>
  <h1>Batata Construções: escolha o logo</h1>
  <p class="aviso">São 3 conceitos diferentes, todos com a mesma paleta e as mesmas fontes, para comparar só o desenho.
  Diga ao Claude qual prefere (1, 2 ou 3, ou "o ícone da 2 com o letreiro da 3"). Até lá, o site e o app usam a
  <b>proposta {ATIVA}</b>.</p>
  <ul class="paleta">{sw}</ul>
  <small>{notas}</small>
  <div class="fontes">
    <p class="t">Barlow Condensed: títulos e chamadas</p>
    <p>Barlow: texto corrido, botões e orçamentos. As duas são do Google Fonts, gratuitas.</p>
  </div>
</header>
<main class="grade">{"".join(cards)}
</main>
</body>
</html>
"""


# ---------------------------------------------------------------- saída
def main():
    for p in (1, 2, 3):
        d = MARCA / f"proposta-{p}"
        d.mkdir(parents=True, exist_ok=True)
        (d / "horizontal.svg").write_text(horizontal(p, "cor"))
        (d / "horizontal-negativo.svg").write_text(horizontal(p, "neg"))
        (d / "vertical.svg").write_text(vertical(p, "cor"))
        (d / "icone.svg").write_text(quadrado(p))
        (d / "mono.svg").write_text(horizontal(p, "mono"))
        (d / "icone-mono.svg").write_text(quadrado(p, "mono"))
    (MARCA / "logo-ativo.svg").write_text(horizontal(ATIVA, "cor"))
    (MARCA / "logo-ativo-negativo.svg").write_text(horizontal(ATIVA, "neg"))
    (MARCA / "icone-ativo.svg").write_text(quadrado(ATIVA))
    (MARCA / "previa.html").write_text(previa())
    print(f"OK: 3 propostas + logo ativo (proposta {ATIVA}) + previa.html em {MARCA}")
    for a, b, n in ((TIJOLO, CIMENTO, "tijolo/cimento"), (GRAFITE, CIMENTO, "grafite/cimento"),
                    (TIJOLO, BRANCO, "tijolo/branco")):
        print(f"  contraste {n}: {contraste(a, b):.2f}:1")


if __name__ == "__main__":
    main()
