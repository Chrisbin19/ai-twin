"""Read, split, embed and save the documents, then test the search:  uv run load.py"""
from agno.knowledge.chunking.recursive import RecursiveChunking
from agno.knowledge.reader.docx_reader import DocxReader
from agno.knowledge.reader.pdf_reader import PDFReader
from agno.knowledge.reader.text_reader import TextReader

from knowledge import FOLDER, knowledge

chunking = RecursiveChunking(chunk_size=500, overlap=75)
readers = {
    ".pdf": PDFReader(chunking_strategy=chunking),
    ".docx": DocxReader(chunking_strategy=chunking),
    ".txt": TextReader(chunking_strategy=chunking),
}
folders = {
    "PUBLIC": FOLDER.parent / "ai-twin-dataset" / "public",
    "PRIVATE": FOLDER / "private",
}

if __name__ == "__main__":
    for visibility, folder in folders.items():
        for path in sorted(folder.iterdir()):
            # loading the same file again replaces its chunks, so nothing is stored twice
            knowledge.insert(
                name=path.name,
                path=str(path),
                reader=readers[path.suffix],
                metadata={"visibility": visibility},
            )
    print(f"\n{knowledge.vector_db.get_count()} chunks saved")

    # no LLM yet: only the closest chunks
    question = "What are the clinic hours?"
    print(f"\nClosest chunks for: {question}")
    for chunk in knowledge.search(question):
        print(f"\n--- {chunk.name}\n{chunk.content[:200]}")
