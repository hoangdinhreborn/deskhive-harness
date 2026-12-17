"""One paginated daily report for the viewer and the chat evidence catalog."""
from dataclasses import dataclass
from functools import lru_cache
from hashlib import sha256
from html import escape
from io import BytesIO
import re
from threading import Lock

import pymupdf

from app.services.report_citations import strip_report_citations


@dataclass(frozen=True)
class ReportPDF:
    name: str
    version: str
    content: bytes
    pages: tuple[str, ...]


_render_lock = Lock()


@lru_cache(maxsize=8)
def overview_pdf(day: str, markdown: str) -> ReportPDF:
    # Never pass untrusted HTML, links or images through to the PDF engine.
    blocks = []
    for line in strip_report_citations(markdown).splitlines():
        line = line.strip()
        if not line:
            continue
        heading = re.match(r"^(#{1,6})\s+", line)
        tag = ("h1" if heading[1] == "#" else "h2") if heading else "p"
        body = line[heading.end():] if heading else re.sub(r"^[-*]\s+", "• ", line)
        body = re.sub(r"!?\[([^\]]+)\]\([^)]+\)", r"\1", body)
        body = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", escape(body.replace("`", "")))
        blocks.append(f"<{tag}>{body}</{tag}>")
    css = ("body {font-family:sans-serif;color:#253454;font-size:11pt;line-height:1.4}"
           "h1 {font-size:19pt;color:#163773} h2 {font-size:14pt;color:#205998} p {margin:7pt 0}")
    with _render_lock, BytesIO() as buf:
        story = pymupdf.Story(html="".join(blocks) or "<p>Chưa có nội dung báo cáo.</p>", user_css=css)
        sheet = pymupdf.paper_rect("a4")
        writer = pymupdf.DocumentWriter(buf)
        try:
            story.write(writer, lambda *_: (sheet, sheet + (40, 42, -40, -42), None))
        finally:
            writer.close()
        content = buf.getvalue()
        with pymupdf.open(stream=content, filetype="pdf") as doc:
            pages = tuple(page.get_text() for page in doc)
    version = sha256(markdown.encode()).hexdigest()[:16]
    return ReportPDF(f"Báo cáo tổng quan trong ngày {day}.pdf", version, content, pages)
