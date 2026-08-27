#!/usr/bin/env python3
"""Export goldbit-gap-analysis-v2.md to PDF."""
from __future__ import annotations

import re
import shutil
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "goldbit-gap-analysis-v2.md"
OUTPUT = ROOT / "goldbit-gap-analysis-v2.pdf"
COPY_TO = [
    Path("/Users/ALI/Downloads/Goldbit-Documents/pdf/goldbit-gap-analysis-v2.pdf"),
    Path("/Users/ALI/Downloads/Goldbit-Documents/08-Investor-Data-Room/03-Technical-Due-Diligence/pdf/goldbit-gap-analysis-v2.pdf"),
]

styles = getSampleStyleSheet()
BODY = ParagraphStyle(
    "Body", parent=styles["Normal"], fontName="Helvetica", fontSize=8.5,
    leading=11.5, alignment=TA_LEFT, textColor=colors.HexColor("#222222"), spaceAfter=4,
)
H1 = ParagraphStyle(
    "H1", parent=BODY, fontSize=14, leading=17, spaceAfter=6, spaceBefore=4,
    fontName="Helvetica-Bold", textColor=colors.HexColor("#1a1a2e"),
)
H2 = ParagraphStyle(
    "H2", parent=BODY, fontSize=11, leading=14, spaceAfter=5, spaceBefore=10,
    fontName="Helvetica-Bold", textColor=colors.HexColor("#2d2d44"),
)
H3 = ParagraphStyle(
    "H3", parent=BODY, fontSize=9.5, leading=12, spaceAfter=3, spaceBefore=7,
    fontName="Helvetica-Bold", textColor=colors.HexColor("#3d3d5c"),
)
CELL = ParagraphStyle("Cell", parent=BODY, fontSize=7, leading=9.5, spaceAfter=0)
CELL_HDR = ParagraphStyle("CellHdr", parent=CELL, fontName="Helvetica-Bold", textColor=colors.white)
MONO = ParagraphStyle("Mono", parent=BODY, fontName="Courier", fontSize=7, leading=9.5, leftIndent=6)
RULE_COLOR = colors.HexColor("#c8c8d0")
HDR_BG = colors.HexColor("#3d3d5c")
ALT_ROW = colors.HexColor("#f4f4f8")


def esc(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def md_inline(text: str) -> str:
    text = esc(text.strip())
    text = text.replace("★★★", "[FCA+Inv+Aud]").replace("★★", "[high]").replace("★", "[lens]")
    # Bold first; strip any leftover single-asterisk italics inside to avoid nested tag errors
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"(?<![</\w])\*(?!\*)([^*]+?)\*(?!\*)", r"<i>\1</i>", text)
    text = re.sub(r"`(.+?)`", r"<font name='Courier' size='7'>\1</font>", text)
    return text


def is_table_sep(line: str) -> bool:
    return bool(re.match(r"^\|[\s\-:|]+\|$", line.strip()))


def parse_table_row(line: str) -> list[str]:
    return [p.strip() for p in line.strip().strip("|").split("|")]


def section_rule() -> list:
    return [Spacer(1, 1), HRFlowable(width="100%", thickness=0.6, color=RULE_COLOR, spaceAfter=6, spaceBefore=1)]


def build_table(rows: list[list[str]]) -> Table:
    if not rows:
        return Spacer(1, 1)
    col_count = max(len(r) for r in rows)
    data = []
    for i, row in enumerate(rows):
        padded = row + [""] * (col_count - len(row))
        style = CELL_HDR if i == 0 else CELL
        data.append([Paragraph(md_inline(cell), style) for cell in padded])
    width = 17.2 * cm
    if col_count == 2:
        col_widths = [width * 0.28, width * 0.72]
    elif col_count == 3:
        col_widths = [width * 0.18, width * 0.28, width * 0.54]
    elif col_count == 4:
        col_widths = [width * 0.12, width * 0.18, width * 0.28, width * 0.42]
    elif col_count == 5:
        col_widths = [width * 0.10, width * 0.16, width * 0.22, width * 0.22, width * 0.30]
    else:
        col_widths = [width / col_count] * col_count
    table = Table(data, colWidths=col_widths, repeatRows=1)
    cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), HDR_BG),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.35, RULE_COLOR),
        ("LEFTPADDING", (0, 0), (-1, -1), 3),
        ("RIGHTPADDING", (0, 0), (-1, -1), 3),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]
    for r in range(1, len(data)):
        if r % 2 == 0:
            cmds.append(("BACKGROUND", (0, r), (-1, r), ALT_ROW))
    table.setStyle(TableStyle(cmds))
    return table


def build_story() -> list:
    story = []
    lines = SOURCE.read_text(encoding="utf-8").splitlines()
    i = 0
    while i < len(lines):
        line = lines[i].rstrip()
        if not line:
            story.append(Spacer(1, 3))
            i += 1
            continue
        if line.strip() == "---":
            story.extend(section_rule())
            i += 1
            continue
        if line.startswith("# "):
            story.append(Paragraph(md_inline(line[2:]), H1))
            story.extend(section_rule())
            i += 1
            continue
        if line.startswith("## "):
            story.append(Paragraph(md_inline(line[3:]), H2))
            story.extend(section_rule())
            i += 1
            continue
        if line.startswith("### "):
            story.append(Paragraph(md_inline(line[4:]), H3))
            i += 1
            continue
        if line.startswith("```"):
            i += 1
            buf = []
            while i < len(lines) and not lines[i].startswith("```"):
                buf.append(lines[i])
                i += 1
            if i < len(lines):
                i += 1
            story.append(Paragraph(esc("\n".join(buf)).replace("\n", "<br/>"), MONO))
            story.append(Spacer(1, 4))
            continue
        if line.startswith("|"):
            table_lines = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                if not is_table_sep(lines[i]):
                    table_lines.append(parse_table_row(lines[i]))
                i += 1
            if table_lines:
                story.append(build_table(table_lines))
                story.append(Spacer(1, 6))
            continue
        if line.startswith("- "):
            story.append(Paragraph(f"\u2022 {md_inline(line[2:])}", BODY))
            i += 1
            continue
        if re.match(r"^\d+\.\s", line):
            story.append(Paragraph(md_inline(line), BODY))
            i += 1
            continue
        story.append(Paragraph(md_inline(line), BODY))
        i += 1
    return story


def main() -> None:
    doc = SimpleDocTemplate(
        str(OUTPUT),
        pagesize=A4,
        leftMargin=1.4 * cm,
        rightMargin=1.4 * cm,
        topMargin=1.4 * cm,
        bottomMargin=1.4 * cm,
        title="Goldbit Ltd — Gap Analysis v2",
        author="Goldbit Ltd",
    )
    doc.build(build_story())
    print("Wrote", OUTPUT)
    for dest in COPY_TO:
        try:
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(OUTPUT, dest)
            print("Copied", dest)
        except OSError as e:
            print("Skip copy", dest, e)


if __name__ == "__main__":
    main()
