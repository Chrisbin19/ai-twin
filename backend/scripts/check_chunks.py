"""Print the chunks of a file:  python -m scripts.check_chunks myfile.pdf"""
import sys
from pathlib import Path

from app.rag.chunker import chunk_pages
from app.rag.document_extractor import extract_pages

path = Path(sys.argv[1])
pages = extract_pages(path.read_bytes(), path.suffix.lower())
chunks = chunk_pages(pages)

for chunk in chunks:
    print(f"\n--- chunk {chunk['chunk_number']} | page {chunk['page']} "
          f"| {len(chunk['text'])} characters ---")
    print(chunk["text"])

print(f"\n{len(pages)} pages with text, {len(chunks)} chunks")