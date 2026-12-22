import re

CHUNK_SIZE = 900      # maximum characters in one chunk
CHUNK_OVERLAP = 150   # characters repeated from the previous chunk

# best place to cut first: paragraph, sentence, line, word
BREAKS = [r"\n\n", r"[.!?]\s", r"\n", r"\s"]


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
    text = re.sub(r"[^\S\n]+", " ", text)     # many spaces -> one space
    text = re.sub(r" ?\n ?", "\n", text)      # no spaces around line breaks
    text = re.sub(r"\n{3,}", "\n\n", text)    # at most one blank line
    return text.strip()


def _split(text: str, size: int, overlap: int) -> list[str]:
    parts = []
    start = 0
    while start < len(text):
        if len(text) - start <= size:
            parts.append(text[start:].strip())
            break
        end = _find_end(text, start, size)
        parts.append(text[start:end].strip())
        start = _next_start(text, end, overlap)
    return [part for part in parts if part]


def _find_end(text: str, start: int, size: int) -> int:
    # only look in the second half, so chunks don't become too small
    middle = start + size // 2
    window = text[middle:start + size]
    for pattern in BREAKS:
        matches = list(re.finditer(pattern, window))
        if matches:
            return middle + matches[-1].end()
    return start + size


def _next_start(text: str, end: int, overlap: int) -> int:
    # step back by the overlap, then move forward to the start of a word
    start = end - overlap
    space = re.search(r"\s", text[start:end])
    return start + space.end() if space else start