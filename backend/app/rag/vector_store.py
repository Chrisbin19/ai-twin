"""Save, search and delete document chunks in ChromaDB."""
import os
from pathlib import Path

import chromadb

from app.rag.embeddings import embed_question, embed_texts

CHROMA_PATH = os.getenv("CHROMA_PATH", str(Path(__file__).resolve().parents[2] / "chroma_data"))

client = chromadb.PersistentClient(path=CHROMA_PATH)
collection = client.get_or_create_collection(
    name="document_chunks",
    configuration={"hnsw": {"space": "cosine"}},  # 0 = same meaning, higher = less similar
    embedding_function=None,  # we create the embeddings ourselves
)


def save_chunks(
    document_id: str, expert_id: str, name: str, visibility: str, chunks: list[dict]
) -> None:
    """Embed the chunks and store them with the details needed for filtering."""
    batch_size = client.get_max_batch_size()
    for start in range(0, len(chunks), batch_size):
        batch = chunks[start:start + batch_size]
        texts = [chunk["text"] for chunk in batch]
        collection.upsert(
            ids=[f"{document_id}:{chunk['chunk_number']}" for chunk in batch],
            documents=texts,
            embeddings=embed_texts(texts),
            metadatas=[
                {
                    "document_id": document_id,
                    "expert_id": expert_id,
                    "name": name,
                    "visibility": visibility,
                    "page": chunk["page"] or 0,  # 0 = no page number (DOCX, TXT)
                }
                for chunk in batch
            ],
        )


def search(question: str, include_private: bool = False, limit: int = 5) -> list[dict]:
    """Return the closest chunks from every expert's documents, best match first.

    [{"text": "...", "name": "file.pdf", "page": 1, "distance": 0.32}]
    Only PUBLIC chunks are returned unless include_private is True.
    """
    where = None if include_private else {"visibility": "PUBLIC"}

    result = collection.query(
        query_embeddings=[embed_question(question)],
        n_results=limit,
        where=where,
    )

    # Chroma returns one list per question; we sent one question, so take [0]
    matches = []
    for text, details, distance in zip(
        result["documents"][0], result["metadatas"][0], result["distances"][0]
    ):
        matches.append(
            {
                "text": text,
                "name": details["name"],
                "page": details["page"],
                "distance": distance,
            }
        )
    return matches

def set_visibility(document_id: str, visibility: str) -> None:
    """Mark every chunk of one document as PUBLIC or PRIVATE. The embeddings stay the same."""
    found = collection.get(where={"document_id": document_id}, include=["metadatas"])
    batch_size = client.get_max_batch_size()
    for start in range(0, len(found["ids"]), batch_size):
        end = start + batch_size
        collection.update(
            ids=found["ids"][start:end],
            metadatas=[
                {**details, "visibility": visibility} for details in found["metadatas"][start:end]
            ],
        )


def delete_document(document_id: str) -> None:
    """Remove every chunk of one document."""
    collection.delete(where={"document_id": document_id})


def save_faq(faq_id: str, expert_id: str, question: str, answer: str) -> None:
    """Store an approved FAQ as one entry, or replace it. search() finds it like a PUBLIC chunk."""
    content = f"Question: {question}\nAnswer: {answer}"
    collection.upsert(
        ids=[f"faq:{faq_id}"],
        documents=[content],
        embeddings=embed_texts([content]),
        metadatas=[
            {
                "faq_id": faq_id,
                "expert_id": expert_id,
                "name": "Expert FAQ",
                "visibility": "PUBLIC",
                "page": 0,
            }
        ],
    )


def delete_faq(faq_id: str) -> None:
    """Remove one FAQ. Does nothing if it was never approved."""
    collection.delete(ids=[f"faq:{faq_id}"])


def delete_expert_documents(expert_id: str) -> None:
    """Remove every chunk of every document this expert uploaded, and their approved FAQs."""
    collection.delete(where={"expert_id": expert_id})
