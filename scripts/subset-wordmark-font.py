#!/usr/bin/env python3
"""Rebuild the OFL-licensed Updro wordmark subset without changing its design.

After `bun install --frozen-lockfile`, install the reproducible Python tooling
in a virtual environment (these are not application or CI dependencies):

    python -m pip install fonttools==4.61.1 brotli==1.2.1 uharfbuzz==0.57.0
    python scripts/subset-wordmark-font.py
    python scripts/subset-wordmark-font.py --check

The original Archivo package remains in bun.lock. This script checks its hash,
keeps both variable axes, hinting and layout features, and verifies outlines,
variation deltas and shaping before writing the smaller font. It deliberately
fails if the upstream source changes so a new source receives the same review.
"""

import argparse
import hashlib
import io
import itertools
import json
from pathlib import Path

import uharfbuzz as hb
from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont


ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "node_modules/@fontsource-variable/archivo"
SOURCE = PACKAGE / "files/archivo-latin-standard-normal.woff2"
OUTPUT = ROOT / "src/fonts/updro-wordmark.woff2"
LICENSE = ROOT / "public/fonts/updro-wordmark-LICENSE.txt"
SOURCE_SHA256 = "e3a28eade21a900c7155a247757f4b2834c07bb7ef07ad7efa55cebaac1e8f5e"
TEXT = "UPDROUpdro"


def load_font(data: bytes) -> TTFont:
    return TTFont(io.BytesIO(data), recalcBBoxes=False, recalcTimestamp=False)


def font_bytes(font: TTFont, flavor: str | None) -> bytes:
    output = io.BytesIO()
    previous_flavor = font.flavor
    font.flavor = flavor
    font.save(output, reorderTables=True)
    font.flavor = previous_flavor
    return output.getvalue()


def axes(font: TTFont) -> list[tuple]:
    return [
        (axis.axisTag, axis.minValue, axis.defaultValue, axis.maxValue, axis.flags)
        for axis in font["fvar"].axes
    ]


def shape(font: hb.Font, names: list[str], text: str) -> list[tuple]:
    buffer = hb.Buffer()
    buffer.add_str(text)
    buffer.direction = "ltr"
    buffer.script = "Latn"
    buffer.language = "sv"
    hb.shape(font, buffer, {"kern": True})
    return [
        (names[glyph.codepoint], glyph.cluster, position.x_advance,
         position.y_advance, position.x_offset, position.y_offset)
        for glyph, position in zip(buffer.glyph_infos, buffer.glyph_positions)
    ]


def verify(original: TTFont, reduced: TTFont) -> int:
    assert axes(original) == axes(reduced), "Variable font axes changed"
    assert {axis[0] for axis in axes(reduced)} == {"wght", "wdth"}
    assert original["avar"].segments == reduced["avar"].segments
    assert original["head"].unitsPerEm == reduced["head"].unitsPerEm
    assert original["prep"].program.getBytecode() == reduced["prep"].program.getBytecode()
    expected_characters = {ord(character) for character in TEXT}
    assert set(reduced.getBestCmap()) == expected_characters

    # Comparing all retained glyphs and their full variation deltas protects
    # every interpolation point, including points between the samples below.
    for name in reduced.getGlyphOrder():
        before = original["glyf"][name]
        after = reduced["glyf"][name]
        assert before.getCoordinates(original["glyf"]) == after.getCoordinates(reduced["glyf"]), name
        assert original["hmtx"][name] == reduced["hmtx"][name], name
        assert getattr(before, "program", None) == getattr(after, "program", None), name
        before_deltas = [(v.axes, v.coordinates) for v in original["gvar"].variations.get(name, [])]
        after_deltas = [(v.axes, v.coordinates) for v in reduced["gvar"].variations.get(name, [])]
        assert before_deltas == after_deltas, f"Variation outlines changed: {name}"

    before_hb = hb.Font(hb.Face(font_bytes(original, None)))
    after_hb = hb.Font(hb.Face(font_bytes(reduced, None)))
    before_names = original.getGlyphOrder()
    after_names = reduced.getGlyphOrder()
    characters = sorted(set(TEXT))
    strings = ["UPDRO", "Updro"] + [a + b for a, b in itertools.product(characters, repeat=2)]
    comparisons = 0
    for weight, width in itertools.product([100, 400, 600, 900], [62, 100, 125]):
        location = {"wght": weight, "wdth": width}
        before_hb.set_variations(location)
        after_hb.set_variations(location)
        for text in strings:
            assert shape(before_hb, before_names, text) == shape(after_hb, after_names, text), (text, location)
            comparisons += 1
        before_glyphs = original.getGlyphSet(location=location)
        after_glyphs = reduced.getGlyphSet(location=location)
        for character in characters:
            name = original.getBestCmap()[ord(character)]
            before_pen = DecomposingRecordingPen(before_glyphs)
            after_pen = DecomposingRecordingPen(after_glyphs)
            before_glyphs[name].draw(before_pen)
            after_glyphs[name].draw(after_pen)
            assert before_pen.value == after_pen.value, (name, location)
            assert before_glyphs[name].width == after_glyphs[name].width, (name, location)
    return comparisons


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify checked-in bytes without writing files")
    args = parser.parse_args()
    source = SOURCE.read_bytes()
    assert hashlib.sha256(source).hexdigest() == SOURCE_SHA256, "Upstream Archivo source changed; review it first"
    assert json.loads((PACKAGE / "package.json").read_text())["version"] == "5.3.0"
    original_license = (PACKAGE / "LICENSE").read_text()
    license_text = (
        "Updro Wordmark — a character subset of Archivo, for the Updro logo.\n"
        "Source: @fontsource-variable/archivo 5.3.0, latin standard normal.\n"
        "Modified by subsetting and renaming; original outlines, hinting, kerning\n"
        "and variable wght/wdth axes are preserved. No author endorsement is implied.\n"
        "Rebuild: scripts/subset-wordmark-font.py\n\n" + original_license
    )
    font = load_font(source)
    options = subset.Options()
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.glyph_names = True
    options.notdef_outline = True
    options.hinting = True
    options.recalc_timestamp = False
    options.recalc_bounds = False
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=TEXT)
    subsetter.subset(font)

    # Give the modified font its own family and PostScript names, including
    # named variable instances. Preserve the original copyright attribution.
    for record in font["name"].names:
        if record.nameID != 0:
            record.string = record.toUnicode().replace("Archivo", "UpdroWordmark")
    for name_id, value in {
        1: "Updro Wordmark SemiBold",
        4: "Updro Wordmark SemiBold",
        13: license_text,
        16: "Updro Wordmark",
        17: "Regular",
        25: "UpdroWordmark",
    }.items():
        font["name"].setName(value, name_id, 3, 1, 0x409)

    result = font_bytes(font, "woff2")
    comparisons = verify(load_font(source), load_font(result))
    assert len(result) < len(source) / 2, "Subset is not materially smaller"
    if args.check:
        assert OUTPUT.read_bytes() == result, "Checked-in wordmark font differs from reproducible output"
        assert LICENSE.read_text() == license_text, "Checked-in wordmark license differs"
    else:
        OUTPUT.parent.mkdir(parents=True, exist_ok=True)
        OUTPUT.write_bytes(result)
        LICENSE.write_text(license_text)
    print(json.dumps({
        "source_bytes": len(source), "subset_bytes": len(result),
        "reduction_percent": round(100 * (1 - len(result) / len(source)), 2),
        "sha256": hashlib.sha256(result).hexdigest(),
        "axes": axes(load_font(result)), "shaping_comparisons": comparisons,
        "output": str(OUTPUT.relative_to(ROOT)), "check": args.check,
    }, indent=2))


if __name__ == "__main__":
    main()
