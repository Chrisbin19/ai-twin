from io import BytesIO

import pymupdf
from docx import Document
from docx.table import Table


def extract_pages(content: bytes, extension: str) -> list[dict]:
    """Return [{"page": 1, "text": "..."}]. page is None for DOCX and TXT."""
    if extension == ".pdf":
        pages = _extract_pdf(content)
    elif extension == ".docx":
        pages = [{"page": None, "text": _extract_docx(content)}]
    elif extension == ".txt":
        pages = [{"page": None, "text": content.decode("utf-8-sig")}]
    else:
        raise ValueError("unsupported file format")

    # drop blank pages (and scanned pages, which have no text)
    return [page for page in pages if page["text"].strip()]


def _extract_pdf(content: bytes) -> list[dict]:
    with pymupdf.open(stream=content, filetype="pdf") as pdf:
        if pdf.needs_pass:
            raise ValueError("pdf is password protected")
        return [
            {"page": number, "text": page.get_text()}
            for number, page in enumerate(pdf, start=1)
        ]


def _extract_docx(content: bytes) -> str:
    document = Document(BytesIO(content))
    parts = []

    # goes through paragraphs and tables in the order they appear
    for block in document.iter_inner_content():
        if isinstance(block, Table):
            for row in block.rows:
                parts.append(_row_text(row))
        else:
            parts.append(block.text)

    return "\n".join(parts)


def _row_text(row) -> str:
    values = []
    previous = None
    for cell in row.cells:
        # a merged cell is returned once per column, so skip the repeats
        if cell._tc is previous:
            continue
        previous = cell._tc
        values.append(" ".join(cell.text.split()))
    return " | ".join(values)