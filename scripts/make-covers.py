#!/usr/bin/env python3
"""Gera as capas ilustrativas do acervo (SVG 240x336) em apps/web/public/covers.

Cada capa é desenhada aqui, com formas simples: nada vem de edições comerciais nem da internet.
O rodapé "CAPA ILUSTRATIVA" deixa claro que não é a capa de uma edição real.
Uso: python3 scripts/make-covers.py
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "apps" / "web" / "public" / "covers"
SERIF = "Georgia, 'Times New Roman', serif"
SANS = "Arial, Helvetica, sans-serif"


def cover(slug, bg, ink, author, title_lines, size, art, title_y=86):
    lines = []
    for i, line in enumerate(title_lines):
        y = title_y + i * (size + 6)
        lines.append(
            f'<text x="120" y="{y}" text-anchor="middle" font-family="{SERIF}" '
            f'font-size="{size}" font-weight="bold" fill="{ink}">{line}</text>'
        )
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 336">
<rect width="240" height="336" fill="{bg}"/>
{art}
<rect x="12" y="12" width="216" height="312" fill="none" stroke="{ink}" stroke-opacity=".45"/>
<text x="120" y="38" text-anchor="middle" font-family="{SANS}" font-size="9" letter-spacing="1.2" fill="{ink}">{author}</text>
{"".join(lines)}
<text x="120" y="317" text-anchor="middle" font-family="{SANS}" font-size="6.5" letter-spacing="2" fill="{ink}" fill-opacity=".85">ESTANTE GIL · CAPA ILUSTRATIVA</text>
</svg>
'''
    (OUT / f"{slug}.svg").write_text(svg, encoding="utf-8")


def stars(points, color, r=1.4):
    return "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}"/>' for x, y in points)


COVERS = [
    # Dom Casmurro: os "olhos de ressaca" de Capitu sobre o mar.
    ("dom-casmurro", "#23483e", "#ece9c4", "MACHADO DE ASSIS", ["DOM", "CASMURRO"], 29, """
<path d="M0 236 Q60 206 120 236 T240 236 V336 H0Z" fill="#2f6b5c"/>
<path d="M0 262 Q60 232 120 262 T240 262 V336 H0Z" fill="#b2b88a"/>
<path d="M0 286 Q60 258 120 286 T240 286" fill="none" stroke="#ece9c4" stroke-width="1.5" stroke-opacity=".7"/>
<path d="M58 192 Q86 168 114 192 Q86 214 58 192Z" fill="none" stroke="#ece9c4" stroke-width="2"/>
<path d="M126 192 Q154 168 182 192 Q154 214 126 192Z" fill="none" stroke="#ece9c4" stroke-width="2"/>
<circle cx="86" cy="192" r="8" fill="#ece9c4"/><circle cx="154" cy="192" r="8" fill="#ece9c4"/>
<circle cx="86" cy="192" r="3.5" fill="#23483e"/><circle cx="154" cy="192" r="3.5" fill="#23483e"/>"""),
    # Memórias Póstumas: a lápide e a pena do "defunto autor".
    ("memorias-postumas-de-bras-cubas", "#1f1d24", "#e2c275", "MACHADO DE ASSIS",
     ["MEMÓRIAS", "PÓSTUMAS DE", "BRÁS CUBAS"], 21, """
<path d="M74 300 V214 Q74 170 120 170 Q166 170 166 214 V300Z" fill="#2e2b36" stroke="#e2c275" stroke-width="2"/>
<line x1="96" y1="214" x2="144" y2="214" stroke="#e2c275" stroke-width="1.5"/>
<line x1="100" y1="226" x2="140" y2="226" stroke="#e2c275" stroke-width="1" stroke-opacity=".6"/>
<line x1="104" y1="236" x2="136" y2="236" stroke="#e2c275" stroke-width="1" stroke-opacity=".6"/>
<path d="M150 262 Q192 214 206 172 Q178 206 150 262Z" fill="#e2c275"/>
<line x1="150" y1="262" x2="186" y2="200" stroke="#1f1d24" stroke-width="1"/>
<rect x="40" y="300" width="160" height="4" fill="#e2c275" fill-opacity=".5"/>""", 80),
    # Iracema: a praia do Ceará, o coqueiro, o arco e a flecha.
    ("iracema", "#0f5e6e", "#fbe9c9", "JOSÉ DE ALENCAR", ["IRACEMA"], 31, """
<circle cx="168" cy="176" r="26" fill="#f29a4a"/>
<path d="M0 250 Q60 236 120 250 T240 250 V336 H0Z" fill="#1d8a95"/>
<path d="M0 270 Q60 258 120 270 T240 270 V336 H0Z" fill="#e9c98f"/>
<path d="M74 268 Q70 224 86 186" fill="none" stroke="#6b4423" stroke-width="5"/>
<path d="M86 186 Q60 176 44 192 M86 186 Q74 162 56 160 M86 186 Q100 164 120 164 M86 186 Q112 182 120 202 M86 186 Q92 172 82 150" fill="none" stroke="#2f7a3d" stroke-width="5" stroke-linecap="round"/>
<path d="M150 290 Q176 240 150 210" fill="none" stroke="#fbe9c9" stroke-width="2.5"/>
<line x1="150" y1="290" x2="150" y2="210" stroke="#fbe9c9" stroke-width="1"/>
<line x1="132" y1="250" x2="196" y2="250" stroke="#fbe9c9" stroke-width="2"/>
<path d="M196 250 l-8 -4 v8z" fill="#fbe9c9"/>""", 96),
    # O Cortiço: casinhas coladas e o varal no pátio.
    ("o-cortico", "#8c3b2a", "#f6e3c4", "ALUÍSIO AZEVEDO", ["O CORTIÇO"], 28, """
<line x1="28" y1="176" x2="212" y2="196" stroke="#f6e3c4" stroke-width="1"/>
<rect x="56" y="178" width="14" height="18" fill="#f2b84b"/><rect x="92" y="182" width="12" height="16" fill="#e7e2d4"/>
<rect x="130" y="186" width="16" height="14" fill="#6fa3a0"/><rect x="168" y="190" width="12" height="18" fill="#f2b84b"/>
<g fill="#5e2418">
<path d="M24 300 V236 L52 214 L80 236 V300Z"/><path d="M80 300 V230 L106 210 L132 230 V300Z"/>
<path d="M132 300 V238 L160 216 L188 238 V300Z"/><path d="M188 300 V232 L208 216 L228 232 V300Z"/>
</g>
<g fill="#f6e3c4">
<rect x="38" y="250" width="10" height="12"/><rect x="58" y="250" width="10" height="12"/><rect x="46" y="276" width="12" height="24"/>
<rect x="94" y="244" width="10" height="12"/><rect x="110" y="244" width="10" height="12"/><rect x="100" y="272" width="12" height="28"/>
<rect x="146" y="252" width="10" height="12"/><rect x="166" y="252" width="10" height="12"/><rect x="154" y="278" width="12" height="22"/>
<rect x="198" y="246" width="10" height="12"/><rect x="200" y="276" width="10" height="24"/>
</g>"""),
    # Vidas Secas: o sol do sertão, o chão rachado e o mandacaru.
    ("vidas-secas", "#d8892b", "#3a1f0d", "GRACILIANO RAMOS", ["VIDAS", "SECAS"], 31, """
<circle cx="120" cy="210" r="44" fill="#f6c95e"/>
<path d="M0 248 H240 V336 H0Z" fill="#9b5a25"/>
<path d="M30 262 l18 10 l-6 14 l20 8 M120 256 l-10 16 l14 10 l-8 18 M180 264 l16 8 l-4 16 l18 6" fill="none" stroke="#5a3214" stroke-width="2"/>
<path d="M172 248 V186 Q172 176 180 176 Q188 176 188 186 V248Z" fill="#3e6b3a"/>
<path d="M172 214 H160 Q154 214 154 206 V192 Q154 186 160 186 Q166 186 166 192 V204 H172" fill="#3e6b3a"/>
<path d="M188 222 H198 Q204 222 204 214 V200 Q204 194 198 194 Q192 194 192 200 V212 H188" fill="#3e6b3a"/>
<path d="M58 176 q8 -6 14 0 q6 -6 14 0" fill="none" stroke="#3a1f0d" stroke-width="2"/>""", 92),
    # Capitães da Areia: o trapiche, o barco e o fim de tarde em Salvador.
    ("capitaes-da-areia", "#234e70", "#fbe2b4", "JORGE AMADO", ["CAPITÃES", "DA AREIA"], 25, """
<circle cx="70" cy="214" r="22" fill="#f08a4b"/>
<path d="M0 232 H240 V256 H0Z" fill="#2f6f95"/>
<path d="M0 256 Q80 240 160 256 T240 252 V336 H0Z" fill="#e3b968"/>
<path d="M136 230 H204 L194 244 H146Z" fill="#7a4a2a"/>
<path d="M170 230 V176 L204 224Z" fill="#fbe2b4"/><path d="M168 230 V184 L144 226Z" fill="#f3c98a"/>
<path d="M18 232 V214 H30 V232 M34 232 V206 H44 V232 M48 232 V218 H58 V232" fill="#173a54"/>
<g stroke="#9b6b2e" stroke-width="2"><line x1="40" y1="276" x2="40" y2="300"/><line x1="56" y1="270" x2="56" y2="300"/><line x1="72" y1="274" x2="72" y2="300"/></g>""", 84),
    # O Pequeno Príncipe: o planeta pequeno, a rosa e as estrelas.
    ("o-pequeno-principe", "#1e2a5a", "#f7e7b3", "ANTOINE DE SAINT-EXUPÉRY", ["O PEQUENO", "PRÍNCIPE"], 25, """
""" + stars([(34, 160), (206, 150), (60, 250), (200, 236), (28, 296), (184, 296), (150, 168), (96, 156)], "#f7e7b3") + """
<circle cx="120" cy="266" r="46" fill="#f2c14e"/>
<circle cx="102" cy="254" r="6" fill="#d9a63a"/><circle cx="136" cy="282" r="8" fill="#d9a63a"/><circle cx="140" cy="248" r="4" fill="#d9a63a"/>
<line x1="120" y1="220" x2="120" y2="196" stroke="#3f7a4a" stroke-width="2"/>
<path d="M120 206 q-8 -2 -8 -8" fill="none" stroke="#3f7a4a" stroke-width="2"/>
<circle cx="120" cy="192" r="7" fill="#d6455a"/><path d="M114 190 Q120 182 126 190" fill="#b8344a"/>
<path d="M176 196 q14 -6 26 2" fill="none" stroke="#f7e7b3" stroke-width="1.5" stroke-dasharray="3 3"/>""", 84),
    # Alice: o relógio do Coelho Branco e os naipes do baralho da Rainha.
    ("alice-no-pais-das-maravilhas", "#f2d4e1", "#4b2457", "LEWIS CARROLL", ["ALICE NO PAÍS", "DAS MARAVILHAS"], 19, """
<circle cx="120" cy="232" r="44" fill="#fff6ea" stroke="#4b2457" stroke-width="4"/>
<circle cx="120" cy="182" r="7" fill="none" stroke="#4b2457" stroke-width="3"/>
<g stroke="#4b2457" stroke-width="2">
<line x1="120" y1="196" x2="120" y2="203"/><line x1="120" y1="261" x2="120" y2="268"/><line x1="84" y1="232" x2="91" y2="232"/><line x1="149" y1="232" x2="156" y2="232"/>
</g>
<line x1="120" y1="232" x2="120" y2="206" stroke="#c2345b" stroke-width="3" stroke-linecap="round"/>
<line x1="120" y1="232" x2="138" y2="244" stroke="#4b2457" stroke-width="3" stroke-linecap="round"/>
<path d="M44 286 c-8 -10 4 -18 8 -8 c4 -10 16 -2 8 8 l-8 9z" fill="#c2345b"/>
<path d="M188 284 l9 -12 l9 12 l-9 12z" fill="#c2345b"/>
<path d="M58 188 q12 -16 24 0" fill="none" stroke="#4b2457" stroke-width="1.5" stroke-dasharray="2 3"/>""", 82),
    # A Metamorfose: a janela do quarto de Gregor e o inseto.
    ("a-metamorfose", "#2f3437", "#e6e1d3", "FRANZ KAFKA", ["A METAMORFOSE"], 20, """
<rect x="62" y="132" width="116" height="92" fill="#4a5256" stroke="#e6e1d3" stroke-width="2"/>
<line x1="120" y1="132" x2="120" y2="224" stroke="#e6e1d3" stroke-width="2"/><line x1="62" y1="178" x2="178" y2="178" stroke="#e6e1d3" stroke-width="2"/>
<g stroke="#e6e1d3" stroke-width="2" stroke-linecap="round">
<path d="M104 262 l-22 -10 M104 274 l-26 2 M104 286 l-22 12 M136 262 l22 -10 M136 274 l26 2 M136 286 l22 12"/>
<path d="M112 244 l-8 -14 M128 244 l8 -14"/>
</g>
<ellipse cx="120" cy="276" rx="20" ry="30" fill="#14181a" stroke="#e6e1d3" stroke-width="1.5"/>
<line x1="120" y1="252" x2="120" y2="304" stroke="#e6e1d3" stroke-width="1"/>
<path d="M102 270 h36 M104 284 h32" stroke="#e6e1d3" stroke-width="1" stroke-opacity=".6"/>""", 106),
    # O Hobbit: a porta redonda na colina e a Montanha Solitária ao fundo.
    ("o-hobbit", "#2f5a3a", "#f3e6c0", "J. R. R. TOLKIEN", ["O HOBBIT"], 30, """
<path d="M60 230 L132 140 L204 230Z" fill="#5c6b70"/><path d="M116 160 L132 140 L148 160 L140 156 L132 164 L124 156Z" fill="#f3e6c0"/>
<path d="M150 166 q8 -10 16 -2" fill="none" stroke="#c4442f" stroke-width="2"/>
<path d="M0 252 Q120 186 240 252 V336 H0Z" fill="#6c9a4f"/>
<circle cx="120" cy="262" r="30" fill="#2f7a3d"/><circle cx="120" cy="262" r="24" fill="#3e9150"/>
<circle cx="120" cy="262" r="5" fill="#e3b44a"/>
<path d="M90 292 H150" stroke="#7a5a2f" stroke-width="4"/>
<circle cx="64" cy="246" r="9" fill="#4f7d3d"/><circle cx="180" cy="242" r="11" fill="#4f7d3d"/>""", 92),
    # Mensagem: a caravela sob as estrelas.
    ("mensagem", "#0d2847", "#f2e3b5", "FERNANDO PESSOA", ["MENSAGEM"], 28, """
""" + stars([(40, 150), (70, 170), (190, 160), (210, 186), (150, 146)], "#f2e3b5", 1.2) + """
<path d="M70 252 H170 L156 272 H84Z" fill="#7a4a2a"/>
<line x1="120" y1="252" x2="120" y2="176" stroke="#f2e3b5" stroke-width="2"/>
<line x1="92" y1="252" x2="92" y2="196" stroke="#f2e3b5" stroke-width="1.5"/><line x1="148" y1="252" x2="148" y2="192" stroke="#f2e3b5" stroke-width="1.5"/>
<path d="M104 184 H136 L132 224 H108Z" fill="#f2e3b5"/><path d="M80 204 H104 L100 236 H84Z" fill="#f2e3b5"/><path d="M136 200 H160 L156 234 H140Z" fill="#f2e3b5"/>
<path d="M120 196 v16 M113 204 h14" stroke="#c4442f" stroke-width="3"/>
<path d="M0 276 Q30 266 60 276 T120 276 T180 276 T240 276 V336 H0Z" fill="#1f4f7a"/>
<path d="M0 294 Q30 284 60 294 T120 294 T180 294 T240 294" fill="none" stroke="#f2e3b5" stroke-width="1" stroke-opacity=".5"/>""", 96),
    # Alguma Poesia: o caminho e a pedra no meio dele.
    ("alguma-poesia", "#efe8dc", "#2b2b2b", "CARLOS DRUMMOND DE ANDRADE", ["ALGUMA", "POESIA"], 28, """
<path d="M104 166 H136 L196 304 H44Z" fill="#c9bfae"/>
<path d="M120 172 V186 M120 198 V216 M120 232 V256 M120 274 V300" stroke="#efe8dc" stroke-width="3"/>
<path d="M98 252 Q96 230 118 228 Q144 226 146 248 Q148 264 122 266 Q100 268 98 252Z" fill="#6b6a66"/>
<path d="M108 240 Q118 234 130 238" fill="none" stroke="#8d8b85" stroke-width="2"/>
<line x1="186" y1="210" x2="186" y2="246" stroke="#5a4a36" stroke-width="3"/><circle cx="186" cy="204" r="14" fill="#7d9a5a"/>""", 90),
    # Código Limpo: chaves e linhas de código bem alinhadas.
    ("codigo-limpo", "#12263f", "#e8f1f7", "ROBERT C. MARTIN", ["CÓDIGO", "LIMPO"], 28, """
<text x="58" y="262" text-anchor="middle" font-family="{SANS}" font-size="92" fill="#4fc3d9">{{</text>
<text x="182" y="262" text-anchor="middle" font-family="{SANS}" font-size="92" fill="#4fc3d9">}}</text>
<g stroke-linecap="round" stroke-width="5">
<line x1="92" y1="188" x2="152" y2="188" stroke="#f2b84b"/><line x1="104" y1="204" x2="146" y2="204" stroke="#e8f1f7"/>
<line x1="104" y1="220" x2="136" y2="220" stroke="#7fd18b"/><line x1="104" y1="236" x2="150" y2="236" stroke="#e8f1f7"/>
<line x1="92" y1="252" x2="122" y2="252" stroke="#f2b84b"/>
</g>""".replace("{SANS}", SANS).replace("{{", "{").replace("}}", "}"), 92),
    # O Programador Pragmático: o terminal e a chave de boca.
    ("o-programador-pragmatico", "#10403b", "#e9f3ec", "ANDREW HUNT E DAVID THOMAS", ["O PROGRAMADOR", "PRAGMÁTICO"], 19, """
<rect x="46" y="168" width="148" height="100" rx="8" fill="#0a2724" stroke="#e9f3ec" stroke-width="2"/>
<line x1="46" y1="184" x2="194" y2="184" stroke="#e9f3ec" stroke-width="1.5"/>
<circle cx="58" cy="176" r="3" fill="#e46b55"/><circle cx="68" cy="176" r="3" fill="#f2b84b"/><circle cx="78" cy="176" r="3" fill="#7fd18b"/>
<text x="62" y="214" font-family="monospace" font-size="18" fill="#7fd18b">&gt;_</text>
<line x1="62" y1="232" x2="132" y2="232" stroke="#e9f3ec" stroke-width="3" stroke-opacity=".6"/>
<line x1="62" y1="246" x2="110" y2="246" stroke="#e9f3ec" stroke-width="3" stroke-opacity=".6"/>
<g transform="rotate(-35 170 272)">
<rect x="160" y="250" width="12" height="54" rx="4" fill="#f2b84b"/>
<path d="M154 250 a18 18 0 1 1 24 0 l-6 -10 h-12z" fill="#f2b84b"/>
</g>""", 82),
]

for slug, bg, ink, author, title, size, art, *rest in COVERS:
    cover(slug, bg, ink, author, title, size, art, *rest)
print(f"{len(COVERS)} capas em {OUT}")
