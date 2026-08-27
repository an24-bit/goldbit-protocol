#!/usr/bin/env python3
"""Export markdown files in a folder to PDFs (reportlab)."""
from __future__ import annotations

import re
import sys
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer

styles = getSampleStyleSheet()
BODY = ParagraphStyle(
    "Body",
    parent=styles["Normal"],
    fontName="Helvetica",
    fontSize=10,
    leading=14,
    alignment=TA_LEFT,
    textColor=colors.HexColor("#222222"),
)
H1 = ParagraphStyle("H1", parent=BODY, fontSize=16, leading=20, spaceAfter=10, fontName="Helvetica-Bold")
H2 = ParagraphStyle("H2", parent=BODY, fontSize=12, leading=16, spaceAfter=8, fontName="Helvetica-Bold")
H3 = ParagraphStyle("H3", parent=BODY, fontSize=11, leading=14, spaceAfter=6, fontName="Helvetica-Bold")
MONO = ParagraphStyle("Mono", parent=BODY, fontName="Courier", fontSize=8, leading=11)
ITALIC = ParagraphStyle("Italic", parent=BODY, fontName="Helvetica-Oblique", fontSize=9, leading=12)


def esc(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def md_inline(text: str) -> str:
    text = esc(text.strip())
    text = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", text)
    text = re.sub(r"`(.+?)`", r"<font name='Courier' size='8'>\1</font>", text)
    return text


def build_story(md_path: Path) -> list:
    story = []
    for raw in md_path.read_text(encoding="utf-8").splitlines():
        line = raw.rstrip()
        if not line:
            story.append(Spacer(1, 8))
            continue
        if line.strip() == "---":
            story.append(Spacer(1, 6))
            story.append(HRFlowable(width="100%", thickness=0.5, color=colors.lightgrey))
            story.append(Spacer(1, 6))
            continue
        if line.startswith("# "):
            story.append(Paragraph(md_inline(line[2:]), H1))
            continue
        if line.startswith("## "):
            story.append(Paragraph(md_inline(line[3:]), H2))
            continue
        if line.startswith("### "):
            story.append(Paragraph(md_inline(line[4:]), H3))
            continue
        if line.startswith("|"):
            story.append(Paragraph(md_inline(line.replace("|", " | ")), MONO))
            continue
        if line.startswith("- [ ]") or line.startswith("- [x]"):
            box = "☐" if "[ ]" in line else "☑"
            story.append(Paragraph(f"{box} {md_inline(line[5:].strip())}", BODY))
            continue
        if line.startswith("- "):
            story.append(Paragraph(f"• {md_inline(line[2:])}", BODY))
            continue
        if line.startswith("*") and line.endswith("*") and not line.startswith("**"):
            story.append(Paragraph(md_inline(line.strip("*")), ITALIC))
            continue
        if re.match(r"^\d+\.\s", line):
            story.append(Paragraph(md_inline(line), BODY))
            continue
        story.append(Paragraph(md_inline(line), BODY))
    return story


def export_folder(root: Path, pdf_dir: Path | None = None) -> None:
    out = pdf_dir or root / "pdf"
    out.mkdir(parents=True, exist_ok=True)
    files = sorted(root.glob("Part-*.md"))
    if not files:
        files = sorted(root.glob("*.md"))
    for md_path in files:
        pdf_path = out / f"{md_path.stem}.pdf"
        doc = SimpleDocTemplate(
            str(pdf_path),
            pagesize=A4,
            leftMargin=2 * cm,
            rightMargin=2 * cm,
            topMargin=2 * cm,
            bottomMargin=2 * cm,
            title=md_path.stem,
        )
        doc.build(build_story(md_path))
        print("Wrote", pdf_path)


def main() -> None:
    root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd()
    export_folder(root.resolve())


if __name__ == "__main__":
    main()
