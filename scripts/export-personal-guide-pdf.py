#!/usr/bin/env python3
"""Export Goldbit personal founder guide with professional PDF layout."""
from __future__ import annotations

import re
import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    HRFlowable,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

GOLD = colors.HexColor("#B8860B")
DARK = colors.HexColor("#1a1a1a")
MUTED = colors.HexColor("#555555")
LINE = colors.HexColor("#dddddd")
CALLOUT_BG = colors.HexColor("#f7f5f0")

styles = getSampleStyleSheet()
COVER_TITLE = ParagraphStyle(
    "CoverTitle",
    fontName="Helvetica-Bold",
    fontSize=28,
    leading=34,
    alignment=TA_CENTER,
    textColor=DARK,
    spaceAfter=8,
)
COVER_SUB = ParagraphStyle(
    "CoverSub",
    fontName="Helvetica",
    fontSize=14,
    leading=18,
    alignment=TA_CENTER,
    textColor=MUTED,
    spaceAfter=6,
)
COVER_META = ParagraphStyle(
    "CoverMeta",
    fontName="Helvetica",
    fontSize=10,
    leading=14,
    alignment=TA_CENTER,
    textColor=MUTED,
    spaceAfter=4,
)
SECTION = ParagraphStyle(
    "Section",
    fontName="Helvetica-Bold",
    fontSize=11,
    leading=14,
    textColor=GOLD,
    spaceBefore=14,
    spaceAfter=4,
    letterSpacing=1.2,
)
H2 = ParagraphStyle(
    "H2",
    fontName="Helvetica-Bold",
    fontSize=15,
    leading=19,
    textColor=DARK,
    spaceBefore=4,
    spaceAfter=10,
)
H3 = ParagraphStyle(
    "H3",
    fontName="Helvetica-Bold",
    fontSize=11,
    leading=15,
    textColor=DARK,
    spaceBefore=10,
    spaceAfter=6,
)
BODY = ParagraphStyle(
    "Body",
    fontName="Helvetica",
    fontSize=10,
    leading=15,
    textColor=DARK,
    spaceAfter=4,
)
BULLET = ParagraphStyle("Bullet", parent=BODY, leftIndent=14, bulletIndent=0)
CALLOUT = ParagraphStyle(
    "Callout",
    parent=BODY,
    fontName="Helvetica-Oblique",
    fontSize=10,
    leading=14,
    textColor=MUTED,
    leftIndent=12,
    rightIndent=12,
    spaceBefore=4,
    spaceAfter=4,
)
TOC = ParagraphStyle("TOC", parent=BODY, fontSize=10, leading=16)
FOOTER = ParagraphStyle(
    "Footer",
    parent=BODY,
    fontSize=9,
    leading=12,
    textColor=MUTED,
    alignment=TA_CENTER,
    spaceBefore=16,
)
LINK = ParagraphStyle(
    "Link",
    parent=BODY,
    fontName="Helvetica",
    fontSize=7,
    leading=9,
    wordWrap="CJK",
)
ADDR = ParagraphStyle(
    "Addr",
    parent=BODY,
    fontName="Courier",
    fontSize=7,
    leading=9,
    wordWrap="CJK",
)


def esc(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def inline(text: str) -> str:
    text = esc(text.strip())
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"`(.+?)`", r"<font name='Courier' size='8'>\1</font>", text)
    return text


def is_table_row(line: str) -> bool:
    return line.startswith("|") and "|" in line[1:]


def is_table_sep(line: str) -> bool:
    return bool(re.match(r"^\|[\s\-:|]+\|$", line.strip()))


def parse_table_rows(lines: list[str], start: int) -> tuple[list[list[str]], int]:
    rows: list[list[str]] = []
    i = start
    while i < len(lines) and is_table_row(lines[i]):
        if not is_table_sep(lines[i]):
            cells = [c.strip() for c in lines[i].strip("|").split("|")]
            rows.append(cells)
        i += 1
    return rows, i


def table_flowable(rows: list[list[str]]) -> Table:
    if not rows:
        return Spacer(1, 1)
    col_count = max(len(r) for r in rows)
    LINK = ParagraphStyle(
        "LinkCell",
        parent=BODY,
        fontName="Helvetica",
        fontSize=7,
        leading=9,
        wordWrap="CJK",
    )
    ADDR = ParagraphStyle(
        "AddrCell",
        parent=BODY,
        fontName="Courier",
        fontSize=7,
        leading=9,
        wordWrap="CJK",
    )
    data = []
    for r_idx, row in enumerate(rows):
        padded = row + [""] * (col_count - len(row))
        cells = []
        for c in padded:
            if r_idx == 0:
                style = ParagraphStyle(
                    "TH",
                    parent=BODY,
                    fontName="Helvetica-Bold",
                    fontSize=9,
                    textColor=colors.white,
                )
            elif c.startswith("http"):
                style = LINK
            elif c.startswith("0x") and len(c) >= 42:
                style = ADDR
            else:
                style = BODY
            cells.append(Paragraph(inline(c), style))
        data.append(cells)
    # Wider last column if 3+ columns (often URLs)
    page_w = 16.5 * cm
    if col_count == 3:
        col_widths = [4.2 * cm, 5.8 * cm, page_w - 10 * cm]
    elif col_count == 2:
        col_widths = [5.5 * cm, page_w - 5.5 * cm]
    else:
        col_widths = [page_w / col_count] * col_count
    tbl = Table(data, colWidths=col_widths, hAlign="LEFT")
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), GOLD),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, CALLOUT_BG]),
                ("GRID", (0, 0), (-1, -1), 0.25, LINE),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    return tbl


def callout_box(text: str) -> Table:
    inner = Paragraph(inline(text), CALLOUT)
    box = Table([[inner]], colWidths=[16.5 * cm])
    box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), CALLOUT_BG),
                ("BOX", (0, 0), (-1, -1), 0.5, GOLD),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    return box


def build_story(md_path: Path) -> list:
    lines = md_path.read_text(encoding="utf-8").splitlines()
    story: list = []
    i = 0
    cover_done = False
    in_contents = False

    while i < len(lines):
        line = lines[i].rstrip()
        stripped = line.strip()

        if not stripped:
            story.append(Spacer(1, 6))
            i += 1
            continue

        if stripped == "---":
            story.append(Spacer(1, 4))
            story.append(HRFlowable(width="100%", thickness=0.75, color=LINE))
            story.append(Spacer(1, 8))
            i += 1
            continue

        if stripped.startswith("# SECTION ") or stripped == "# QUICK REFERENCE":
            if cover_done:
                story.append(PageBreak())
            label = stripped[2:].strip()
            story.append(Paragraph(label.upper(), SECTION))
            i += 1
            continue

        if stripped.startswith("# Goldbit") and not cover_done:
            story.append(Spacer(1, 3 * cm))
            story.append(Paragraph("Goldbit", COVER_TITLE))
            i += 1
            continue

        if stripped.startswith("## Personal Founder Guide"):
            story.append(Paragraph("Personal Founder Guide", COVER_SUB))
            i += 1
            continue

        if stripped.startswith("### PASS"):
            story.append(Paragraph(inline(stripped[4:]), COVER_SUB))
            story.append(Spacer(1, 1.5 * cm))
            i += 1
            continue

        if stripped.startswith("**Prepared for:**"):
            while i < len(lines) and (
                lines[i].strip().startswith("**")
                or lines[i].strip().startswith("*Disclaimer")
            ):
                story.append(Paragraph(inline(lines[i].strip()), COVER_META))
                i += 1
            cover_done = True
            story.append(PageBreak())
            continue

        if stripped == "## Contents":
            in_contents = True
            story.append(Paragraph("Contents", H2))
            i += 1
            continue

        if in_contents and is_table_row(stripped):
            rows, i = parse_table_rows(lines, i)
            story.append(table_flowable(rows))
            story.append(Spacer(1, 10))
            if i < len(lines) and lines[i].strip().startswith("# SECTION"):
                in_contents = False
            continue

        if is_table_row(stripped):
            rows, i = parse_table_rows(lines, i)
            story.append(Spacer(1, 4))
            story.append(table_flowable(rows))
            story.append(Spacer(1, 10))
            continue

        if stripped.startswith("## "):
            in_contents = False
            story.append(Paragraph(inline(stripped[3:]), H2))
            i += 1
            continue

        if stripped.startswith("### "):
            story.append(Paragraph(inline(stripped[4:]), H3))
            i += 1
            continue

        if stripped.startswith("> "):
            quote_lines = []
            while i < len(lines) and lines[i].strip().startswith("> "):
                quote_lines.append(lines[i].strip()[2:].strip())
                i += 1
            story.append(callout_box(" ".join(quote_lines)))
            story.append(Spacer(1, 8))
            continue

        if stripped.startswith("- [ ]") or stripped.startswith("- [x]"):
            box = "☐" if "[ ]" in stripped else "☑"
            story.append(Paragraph(f"{box}&nbsp;&nbsp;{inline(stripped[5:].strip())}", BULLET))
            i += 1
            continue

        if stripped.startswith("- Address:") or stripped.startswith("- Etherscan:"):
            story.append(Paragraph(inline(stripped), ADDR if "0x" in stripped else LINK))
            i += 1
            continue

        if stripped.startswith("- "):
            story.append(Paragraph(f"•&nbsp;&nbsp;{inline(stripped[2:])}", BULLET))
            i += 1
            continue

        if re.match(r"^\d+\.\s", stripped):
            story.append(Paragraph(inline(stripped), BULLET))
            i += 1
            continue

        if stripped.startswith("**Say:**") or stripped.startswith("**Think of it as:**"):
            story.append(Paragraph(inline(stripped), H3))
            i += 1
            continue

        if stripped.startswith("*") and stripped.endswith("*") and not stripped.startswith("**"):
            story.append(Paragraph(inline(stripped.strip("*")), CALLOUT))
            i += 1
            continue

        if stripped.startswith("**Ali Niazi"):
            story.append(Spacer(1, 12))
            story.append(Paragraph(inline(stripped), FOOTER))
            i += 1
            continue

        story.append(Paragraph(inline(stripped), BODY))
        i += 1

    return story


def export(md_path: Path, pdf_path: Path) -> None:
    doc = SimpleDocTemplate(
        str(pdf_path),
        pagesize=A4,
        leftMargin=2 * cm,
        rightMargin=2 * cm,
        topMargin=2 * cm,
        bottomMargin=2.2 * cm,
        title="Goldbit Personal Founder Guide",
    )
    doc.build(build_story(md_path))
    print("Wrote", pdf_path)


def main() -> None:
    md = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd() / "Goldbit-Personal-Guide-PASS-Investors-and-Licence.md"
    pdf = Path(sys.argv[2]) if len(sys.argv) > 2 else md.parent / "pdf" / f"{md.stem}.pdf"
    pdf.parent.mkdir(parents=True, exist_ok=True)
    export(md.resolve(), pdf.resolve())


if __name__ == "__main__":
    main()
