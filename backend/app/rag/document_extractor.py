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

    return [page for page in pages if page["text"].strip()]


def _extract_pdf(content: bytes) -> list[dict]:
    with pymupdf.open(stream=content, filetype="pdf") as pdf:
        if pdf.needs_pass:
            raise ValueError("pdf is password protected")
        pages = []
        previous = None  # the last table of the page before, in case it continues
        for number, page in enumerate(pdf, start=1):
            text, previous = _pdf_page_text(page, previous)
            pages.append({"page": number, "text": text})
        return pages


def _pdf_page_text(page, previous: dict | None) -> tuple[str, dict | None]:
    """Return the page's text with each table row on one line, and the page's last table.

    A row looks like "Test: HbA1c | Fasting needed?: No", so it makes sense on its own.
    """
    lines = [
        {
            "text": "".join(span["text"] for span in line["spans"]),
            "box": pymupdf.Rect(line["bbox"]),
            "bold": all(span["flags"] & pymupdf.TEXT_FONT_BOLD for span in line["spans"]),
        }
        for block in page.get_text("dict", flags=pymupdf.TEXTFLAGS_TEXT)["blocks"]
        for line in block["lines"]
    ]
    tables = []
    for found in page.find_tables().tables:
        table = _read_table(found, lines, previous)
        if table:
            tables.append(table)
            previous = table
    if not tables:
        return page.get_text(), None

    parts = []
    written = set()
    for line in lines:
        middle = (line["box"].tl + line["box"].br) / 2
        table = next((table for table in tables if middle in table["box"]), None)
        if table is None:
            parts.append(line["text"])
        elif id(table) not in written:  # the whole table goes where its first line was
            written.add(id(table))
            parts += table["rows"]
    return "\n".join(parts), tables[-1]


def _read_table(found, lines: list[dict], previous: dict | None) -> dict | None:
    """Return the table's rows as text, or None if it is better read as normal text."""
    box = pymupdf.Rect(found.bbox)
    cells = [[_one_line(cell) for cell in row] for row in _fill_merged(found)]
    if found.col_count < 2 or not cells:
        return None

    first_row = pymupdf.Rect(found.rows[0].bbox)
    in_first_row = [
        line for line in lines if (line["box"].tl + line["box"].br) / 2 in first_row
    ]
    has_bold_names = bool(in_first_row) and all(line["bold"] for line in in_first_row)

    # a table that continues from the page before may not repeat its column names
    continues = (
        previous is not None
        and previous["bold_names"]
        and not has_bold_names
        and len(previous["names"]) == found.col_count
        and abs(previous["box"].x0 - box.x0) < 5
        and abs(previous["box"].x1 - box.x1) < 5
    )
    if continues:
        names, bold_names = previous["names"], True
    else:
        names, bold_names = cells.pop(0), has_bold_names

    # blank forms and wrongly detected tables are mostly empty
    filled = sum(bool(cell) for row in cells for cell in row)
    if not cells or not all(names) or filled < len(cells) * len(names) / 2:
        return None

    rows = [
        " | ".join(f"{name}: {cell}" for name, cell in zip(names, row) if cell)
        for row in cells
        if any(row)
    ]
    return {"box": box, "names": names, "bold_names": bold_names, "rows": rows}


def _fill_merged(found) -> list[list[str]]:
    """Repeat a cell that covers several rows in each of them."""
    lefts = [
        next((row.cells[column][0] for row in found.rows if row.cells[column]), None)
        for column in range(found.col_count)
    ]
    rows = []
    for row, values in zip(found.rows, found.extract()):
        filled = []
        right_edge = 0  # where the last real cell of this row ends
        for column, (cell, value) in enumerate(zip(row.cells, values)):
            if cell:
                right_edge = cell[2]
            elif rows and lefts[column] is not None and right_edge <= lefts[column] + 1:
                value = rows[-1][column]
            filled.append(value or "")
        rows.append(filled)
    return rows


def _one_line(text: str) -> str:
    return " ".join(text.split())


def _extract_docx(content: bytes) -> str:
    document = Document(BytesIO(content))
    parts = []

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
        if cell._tc is previous:
            continue
        previous = cell._tc
        values.append(" ".join(cell.text.split()))
    return " | ".join(values)