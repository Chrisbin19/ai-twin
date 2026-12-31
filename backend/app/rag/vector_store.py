"""Save, search and delete document chunks in ChromaDB."""
import math
import os
from collections import Counter
from contextlib import contextmanager
from pathlib import Path

import chromadb

from app.rag.embeddings import embed_question, embed_texts
from app.rag.keyword_index import KeywordIndex

CHROMA_PATH = os.getenv("CHROMA_PATH", str(Path(__file__).resolve().parents[2] / "chroma_data"))

client = chromadb.PersistentClient(path=CHROMA_PATH)
collection = client.get_or_create_collection(
    name="document_chunks",
    configuration={"hnsw": {"space": "cosine"}},  # 0 = same meaning, higher = less similar
    embedding_function=None,  # we create the embeddings ourselves
)

# chosen with scripts/check_retrieval.py; run it again after changing any of these
CANDIDATES = 20  # how many chunks each way of searching suggests
MAX_DISTANCE = 0.85  # only drops clearly unrelated chunks; the LLM decides if the rest answer
SURE_MEANING_MATCHES = 3  # the closest meanings are always kept
SURE_WORD_MATCHES = 3  # the best word matches may be further away than MAX_DISTANCE
EXTRA_PER_WORDING = 2  # how many chunks each other wording of a question may add

_version = object()  # replaced after every change to the collection
_keyword_indexes: dict[bool, tuple[object, KeywordIndex]] = {}  # include_private -> its index


def save_chunks(
    document_id: str, expert_id: str, name: str, visibility: str, chunks: list[dict]
) -> None:
    """Embed the chunks and store them with the details needed for filtering."""
    with _changing_chunks():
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


def search(
    question: str,
    include_private: bool = False,
    limit: int = 8,
    max_distance: float = MAX_DISTANCE,
) -> list[dict]:
    """Return the best chunks from every expert's documents, best match first.

    [{"text": "...", "name": "file.pdf", "page": 1, "distance": 0.32}]
    Finds chunks by meaning and by shared words, then merges both lists.
    Only PUBLIC chunks are returned unless include_private is True.
    """
    where = None if include_private else {"visibility": "PUBLIC"}
    vector = embed_question(question)

    result = collection.query(query_embeddings=[vector], n_results=CANDIDATES, where=where)
    # Chroma returns one list per question; we sent one question, so take [0]
    chunks = {
        chunk_id: _match(text, details, distance)
        for chunk_id, text, details, distance in zip(
            result["ids"][0], result["documents"][0], result["metadatas"][0], result["distances"][0]
        )
    }
    by_meaning = [
        chunk_id for chunk_id in _without_repeats(list(chunks), chunks)
        if chunks[chunk_id]["distance"] <= max_distance
    ]

    by_words = _keyword_index(include_private).search(question, CANDIDATES)
    missing = [chunk_id for chunk_id in by_words if chunk_id not in chunks]
    if missing:
        # read from Chroma with the same filter, so an old index can't reveal a PRIVATE chunk
        found = collection.get(
            ids=missing, where=where, include=["documents", "metadatas", "embeddings"]
        )
        for chunk_id, text, details, other in zip(
            found["ids"], found["documents"], found["metadatas"], found["embeddings"]
        ):
            chunks[chunk_id] = _match(text, details, _distance(vector, other))
    by_words = _without_repeats([chunk_id for chunk_id in by_words if chunk_id in chunks], chunks)
    # the best word matches count even if their meaning looks far away
    by_words = [
        chunk_id for place, chunk_id in enumerate(by_words)
        if place < SURE_WORD_MATCHES or chunks[chunk_id]["distance"] <= max_distance
    ]

    # a chunk scores by its place in each list, so one that is high in both comes first
    scores = Counter()
    for ranking in (by_meaning, by_words):
        for place, chunk_id in enumerate(ranking):
            scores[chunk_id] += 1 / (60 + place)
    ranked = _without_repeats([chunk_id for chunk_id, _ in scores.most_common()], chunks)

    # in a large index, word matches must not push out the closest meanings
    kept = [chunk_id for chunk_id in ranked if chunk_id in by_meaning[:SURE_MEANING_MATCHES]]
    kept = (kept + [chunk_id for chunk_id in ranked if chunk_id not in kept])[:limit]
    return [chunks[chunk_id] for chunk_id in ranked if chunk_id in kept]


def search_wordings(question: str, others: list[str], include_private: bool = False) -> list[dict]:
    """Return everything search() finds for the question, plus the best chunks for other wordings.

    One wording can miss a passage that uses different words. The others only add chunks, so they
    can never push out what the question itself finds.
    """
    chunks = search(question, include_private)
    seen = {" ".join(chunk["text"].split()) for chunk in chunks}
    for other in dict.fromkeys(others):  # without repeats
        if other == question:
            continue
        for chunk in search(other, include_private, limit=EXTRA_PER_WORDING):
            text = " ".join(chunk["text"].split())
            if text not in seen:
                seen.add(text)
                chunks.append(chunk)
    return chunks


def _match(text: str, details: dict, distance: float) -> dict:
    return {
        "text": text, "name": details["name"], "page": details["page"], "distance": distance
    }


def _distance(first, second) -> float:
    """Cosine distance, as Chroma calculates it."""
    dot = sum(a * b for a, b in zip(first, second))
    return float(1 - dot / (math.hypot(*first) * math.hypot(*second)))


def _without_repeats(chunk_ids: list[str], chunks: dict[str, dict]) -> list[str]:
    """Keep the first of any chunks with the same text, such as from a file uploaded twice."""
    first_with_text = {}
    for chunk_id in chunk_ids:
        first_with_text.setdefault(" ".join(chunks[chunk_id]["text"].split()), chunk_id)
    return list(first_with_text.values())


def _keyword_index(include_private: bool) -> KeywordIndex:
    """Return the index of every chunk this person may see. Built again after any change."""
    version = _version  # read before the chunks, so a change made meanwhile isn't missed
    saved = _keyword_indexes.get(include_private)
    if saved and saved[0] is version:
        return saved[1]
    found = collection.get(
        where=None if include_private else {"visibility": "PUBLIC"}, include=["documents"]
    )
    index = KeywordIndex(dict(zip(found["ids"], found["documents"])))
    _keyword_indexes[include_private] = (version, index)
    return index


@contextmanager
def _changing_chunks():
    """Wrap every change to the collection, so the keyword index is built again."""
    global _version
    try:
        yield
    finally:  # a change that failed halfway may still have changed something
        _version = object()


def set_visibility(document_id: str, visibility: str) -> None:
    """Mark every chunk of one document as PUBLIC or PRIVATE. The embeddings stay the same."""
    found = collection.get(where={"document_id": document_id}, include=["metadatas"])
    with _changing_chunks():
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
    with _changing_chunks():
        collection.delete(where={"document_id": document_id})


def save_faq(faq_id: str, expert_id: str, question: str, answer: str) -> None:
    """Store an approved FAQ as one entry, or replace it. search() finds it like a PUBLIC chunk."""
    content = f"Question: {question}\nAnswer: {answer}"
    with _changing_chunks():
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
    with _changing_chunks():
        collection.delete(ids=[f"faq:{faq_id}"])


def delete_expert_documents(expert_id: str) -> None:
    """Remove every chunk of every document this expert uploaded, and their approved FAQs."""
    with _changing_chunks():
        collection.delete(where={"expert_id": expert_id})
