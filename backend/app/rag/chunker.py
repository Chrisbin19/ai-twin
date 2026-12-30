import re

# chosen with scripts/check_retrieval.py; documents must be uploaded again after a change
CHUNK_SIZE = 400
CHUNK_OVERLAP = 120

BREAKS = [r"\n\n", r"[.!?]\s", r"\n", r"\s"]
TABLE_ROW = r"[^\n]* \| [^\n]*\n?"  # one line, as written by document_extractor.py


def chunk_pages(
    pages: list[dict], size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP
) -> list[dict]:
    """Return [{"chunk_number": 0, "page": 1, "text": "..."}].

    Each page is split on its own, so every chunk has one correct page number.
    """
    if not 0 <= overlap < size / 2:
        raise ValueError("overlap must be less than half of size")

    chunks = []
    for page in pages:
        for text in _split(_clean(page["text"]), size, overlap):
            chunks.append(
                {"chunk_number": len(chunks), "page": page["page"], "text": text}
            )
    return chunks


def _clean(text: str) -> str:
    text = text.replace("\x00", "").replace("\r\n", "\n")
    text = re.sub(r"[^\S\n]+", " ", text)     
    text = re.sub(r" ?\n ?", "\n", text)      
    text = re.sub(r"\n{3,}", "\n\n", text)    
    return text.strip()


def _split(text: str, size: int, overlap: int) -> list[str]:
    rows = [match.span() for match in re.finditer(TABLE_ROW, text)]
    parts = []
    start = 0
    last_end = 0
    while start < len(text):
        if len(text) - start <= size:
            parts.append(text[start:].strip())
            break
        end = _find_end(text, start, size, rows)
        if end <= last_end:  # only the overlap would fit, so continue without it
            start = last_end
            continue
        parts.append(text[start:end].strip())
        last_end = end
        start = _next_start(text, start, end, overlap, rows)
    return [part for part in parts if part]


def _find_end(text: str, start: int, size: int, rows: list[tuple[int, int]]) -> int:
    middle = start + size // 2
    window = text[middle:start + size]
    for pattern in BREAKS:
        ends = [middle + match.end() for match in re.finditer(pattern, window)]
        ends = [end for end in ends if not _row_around(end, rows)]
        if ends:
            return ends[-1]

    # a table row fills the end of the window: stop before it, unless it is too long to fit
    row = _row_around(start + size, rows)
    if row and row[0] > start:
        return row[0]
    spaces = list(re.finditer(r"\s", window))
    return middle + spaces[-1].end() if spaces else start + size


def _next_start(
    text: str, start: int, end: int, overlap: int, rows: list[tuple[int, int]]
) -> int:
    new_start = end - overlap
    space = re.search(r"\s", text[max(new_start, 0):end])
    if space:
        new_start = max(new_start, 0) + space.end()
    row = _row_around(new_start, rows)
    if row and row[1] <= end:
        new_start = row[0]  # repeat the whole row, not a part of it
    return new_start if new_start > start else end


def _row_around(position: int, rows: list[tuple[int, int]]) -> tuple[int, int] | None:
    """Return the table row that would be cut in two at this position."""
    return next((row for row in rows if row[0] < position < row[1]), None)
