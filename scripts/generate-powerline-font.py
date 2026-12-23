"""Generate the two terminal separator glyphs. Requires FontTools."""
from pathlib import Path
from math import cos, sin, pi
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

def glyph(points):
    pen = TTGlyphPen(None)
    if points:
        pen.moveTo(points[0])
        for point in points[1:]:
            pen.lineTo(point)
        pen.closePath()
    return pen.glyph()

names = [".notdef", "space", "rightSeparator", "leftRound"]
font = FontBuilder(1000, isTTF=True)
font.setupGlyphOrder(names)
font.setupCharacterMap({32: "space", 0xE0B0: "rightSeparator", 0xE0B6: "leftRound"})
arc = [(round(600 - 600 * cos(-pi / 2 + pi * i / 24)),
        round(300 + 500 * sin(-pi / 2 + pi * i / 24))) for i in range(25)]
font.setupGlyf({
    ".notdef": glyph([]), "space": glyph([]),
    "rightSeparator": glyph([(0, -200), (0, 800), (600, 300)]),
    "leftRound": glyph(arc),
})
font.setupHorizontalMetrics({name: (600, 0) for name in names})
font.setupHorizontalHeader(ascent=800, descent=-200)
font.setupNameTable({"familyName": "Portfolio Powerline", "styleName": "Regular",
                    "uniqueFontIdentifier": "PortfolioPowerline-Regular",
                    "fullName": "Portfolio Powerline Regular", "psName": "PortfolioPowerline-Regular"})
font.setupOS2(sTypoAscender=800, sTypoDescender=-200, usWinAscent=800, usWinDescent=200)
font.setupPost()
font.setupMaxp()
target = Path(__file__).resolve().parents[1] / "public/fonts/portfolio-powerline.ttf"
target.parent.mkdir(parents=True, exist_ok=True)
font.save(target)
