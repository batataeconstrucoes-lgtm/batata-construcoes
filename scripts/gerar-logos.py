#!/usr/bin/env python3
"""Gera o logo PROVISÓRIO da Batata Construções (casa minimalista + letreiro em caixa alta).

Uso:  python3 scripts/gerar-logos.py
Sem dependências Python. Os PNGs são rasterizados pelo Google Chrome em modo headless.
Quando chegar o logo definitivo, basta substituir os arquivos listados em marca/LOGO.md.
"""
import shutil
import subprocess
import tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MARCA = RAIZ / "marca"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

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


# ---------------------------------------------------------------- ícone: casa minimalista (caixa 100x100)
def casa(c, traco=8):
    """Telhado, paredes e porta em traço único. c: a = casa, b = porta."""
    return (f'<g fill="none" stroke-width="{traco}" stroke-linecap="square" stroke-linejoin="miter">'
            f'<path d="M10 48L50 14L90 48M22 40V88H78V40" stroke="{c["a"]}"/>'
            f'</g><rect x="43" y="62" width="14" height="26" fill="{c["b"]}"/>')


def cores(variante, mono=GRAFITE):
    if variante == "mono":
        return dict(a=mono, b=mono, t1=mono, t2=mono)
    if variante == "neg":
        return dict(a=CIMENTO, b=BATATA, t1=CIMENTO, t2=BATATA)
    return dict(a=GRAFITE, b=TIJOLO, t1=GRAFITE, t2=TIJOLO)


T1 = dict(s="BATATA", altura=46, traco=12, vao=6)
T2 = dict(s="CONSTRUÇÕES", altura=13, traco=2.4)


def letreiro(c, x, y):
    """BATATA / CONSTRUÇÕES com a mesma largura. Devolve (svg, largura, altura)."""
    W = largura_texto(T1["s"], T1["altura"], T1["traco"], T1["vao"])
    out = [texto(T1["s"], x, y, T1["altura"], T1["traco"], c["t1"], T1["vao"])]
    yy = y + T1["altura"] + 11
    out.append(texto(T2["s"], x, yy, T2["altura"], T2["traco"], c["t2"],
                     vao_para(T2["s"], T2["altura"], T2["traco"], W)))
    return "".join(out), W, yy + T2["altura"] - y


def svg(vb_w, vb_h, corpo, pad=8):
    w, h = vb_w + 2 * pad, vb_h + 2 * pad
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-pad} {-pad} {w:.2f} {h:.2f}" '
            f'width="{w:.0f}" height="{h:.0f}" role="img" aria-label="Batata Construções">'
            f'<title>Batata Construções</title>{corpo}</svg>')


def horizontal(variante, mono=GRAFITE):
    c = cores(variante, mono)
    _, W, h = letreiro(c, 0, 0)
    txt, _, _ = letreiro(c, 118, (100 - h) / 2 + 4)
    return svg(118 + W, 100, casa(c) + txt)


def vertical(variante="cor"):
    c = cores(variante)
    _, W, h = letreiro(c, 0, 0)
    txt, _, _ = letreiro(c, 0, 116)
    return svg(W, 116 + h, f'<g transform="translate({(W - 100) / 2:.2f} 0)">{casa(c)}</g>' + txt)


def quadrado(tam=512, escala=0.62, fundo=CIMENTO, variante="cor", raio=0):
    """Ícone quadrado (app, avatar). A casa fica dentro da zona segura de recorte redondo."""
    c = cores(variante)
    lado = tam * escala
    off = (tam - lado) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {tam} {tam}" width="{tam}" height="{tam}">'
            f'<rect width="{tam}" height="{tam}" rx="{raio}" fill="{fundo}"/>'
            f'<g transform="translate({off:.2f} {off + lado * 0.02:.2f}) scale({lado / 100:.4f})">{casa(c)}</g></svg>')



# ---------------------------------------------------------------- contraste (WCAG)
def _lum(hexa):
    r, g, b = (int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5))
    f = lambda v: v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contraste(a, b):
    la, lb = sorted((_lum(a), _lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


# ---------------------------------------------------------------- PNG via Chrome headless
def png(svg_ou_html, destino, w, h):
    if not Path(CHROME).exists():
        print(f"  [aviso] Chrome não encontrado; {destino.name} não gerado")
        return
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "x.html"
        corpo = svg_ou_html if svg_ou_html.lstrip().startswith("<!DOCTYPE") else (
            f'<!DOCTYPE html><html><body style="margin:0">{svg_ou_html}</body></html>')
        f.write_text(corpo)
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                        f"--window-size={w},{h}", f"--screenshot={Path(tmp) / 'x.png'}",
                        f.as_uri()], check=True, capture_output=True, cwd=tmp)
        shutil.copyfile(Path(tmp) / "x.png", destino)


def og_html(logo):
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{{margin:0;width:1200px;height:630px;background:{CIMENTO};display:flex;flex-direction:column;
align-items:center;justify-content:center;gap:40px;font-family:-apple-system,"Helvetica Neue",Arial,sans-serif}}
.l svg{{width:760px;height:auto}} p{{margin:0;font-size:38px;color:{GRAFITE};font-weight:600}}
.b{{position:absolute;left:0;right:0;bottom:0;height:18px;background:{TIJOLO}}}</style></head>
<body><div class="l">{logo}</div><p>Reformas, pisos, alvenaria e hidráulica em Porto Alegre</p><div class="b"></div></body></html>"""


def main():
    ic = MARCA / "icones"
    ic.mkdir(parents=True, exist_ok=True)
    arquivos = {
        "logo-ativo.svg": horizontal("cor"),
        "logo-ativo-negativo.svg": horizontal("neg"),
        "logo-mono.svg": horizontal("mono"),
        "logo-vertical.svg": vertical(),
        "icone-ativo.svg": quadrado(),
        "icones/favicon.svg": quadrado(100, 0.72, GRAFITE, "neg", raio=20),
    }
    for nome, conteudo in arquivos.items():
        (MARCA / nome).write_text(conteudo)
    png(quadrado(512), ic / "icon-512.png", 512, 512)
    png(quadrado(192), ic / "icon-192.png", 192, 192)
    png(quadrado(512, 0.5), ic / "maskable-512.png", 512, 512)
    png(quadrado(180, 0.6), ic / "apple-touch-icon.png", 180, 180)
    png(quadrado(32, 0.8, GRAFITE, "neg", raio=6), ic / "favicon-32.png", 32, 32)
    png(og_html(horizontal("cor")), MARCA / "og.png", 1200, 630)
    print("OK: logo provisório, ícones e og.png em marca/")
    for a, b, n in ((TIJOLO, CIMENTO, "tijolo/cimento"), (GRAFITE, CIMENTO, "grafite/cimento"),
                    (TIJOLO, BRANCO, "tijolo/branco")):
        print(f"  contraste {n}: {contraste(a, b):.2f}:1")


if __name__ == "__main__":
    main()

