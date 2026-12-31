"""Split the sample documents again with the current chunk settings:  python -m scripts.rechunk

Stop the backend first. Only documents already uploaded from ai-twin-dataset/public are changed.
Their IDs and visibility stay the same, and running it twice is safe.
"""
import re
import sys
from pathlib import Path

from sqlalchemy import text

from app.core.database import engine
from app.rag.chunker import CHUNK_OVERLAP, CHUNK_SIZE, chunk_pages
from app.rag.document_extractor import extract_pages
from app.rag.vector_store import collection, save_chunks

DOCUMENTS = Path(__file__).resolve().parents[2] / "ai-twin-dataset" / "public"


def main() -> None:
    query = text("SELECT document_id, expert_id, name, visibility FROM documents")
    with engine.connect() as connection:
        rows = connection.execute(query).mappings().all()

    print(f"Chunk size {CHUNK_SIZE}, overlap {CHUNK_OVERLAP}\n")
    skipped = 0
    for path in sorted(DOCUMENTS.iterdir()):
        uploads = [row for row in rows if row["name"] == path.name]
        if not uploads:
            print(f"SKIPPED    {path.name}: not uploaded yet")
            skipped += 1
            continue
        pages = extract_pages(path.read_bytes(), path.suffix.lower())
        chunks = chunk_pages(pages)
        for row in uploads:
            if not _replace_chunks(row, pages, chunks):
                skipped += 1

    if skipped:
        sys.exit(f"\n{skipped} skipped. Upload those on the documents page if you need them.")
    print("\nDone. Start the backend again.")


def _replace_chunks(row, pages: list[dict], chunks: list[dict]) -> bool:
    """Replace the chunks of one document. Returns False if it was left alone."""
    document_id = str(row["document_id"])
    old = collection.get(where={"document_id": document_id}, include=["documents"])
    new = {f"{document_id}:{chunk['chunk_number']}": chunk["text"] for chunk in chunks}

    if dict(zip(old["ids"], old["documents"])) == new:
        print(f"UNCHANGED  {row['name']}: {len(new)} chunks")
        return True

    # an upload with the same name may be a different file, which must not be overwritten
    if not chunks or _words(old["documents"]) - _words([page["text"] for page in pages]):
        print(f"SKIPPED    {row['name']}: the uploaded file differs from the one in the folder")
        return False

    save_chunks(document_id, str(row["expert_id"]), row["name"], row["visibility"], chunks)
    extra = [chunk_id for chunk_id in old["ids"] if chunk_id not in new]
    if extra:  # fewer chunks than before
        collection.delete(ids=extra)
    print(f"UPDATED    {row['name']}: {len(old['ids'])} -> {len(new)} chunks")
    return True


def _words(texts: list[str]) -> set[str]:
    """Return the words of each text, without its first and last, which a chunk may cut in two."""
    return {
        word
        for text_ in texts
        for word in re.findall(r"\w+", " ".join(text_.split()[1:-1]).lower())
    }


if __name__ == "__main__":
    main()
