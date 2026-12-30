"""The knowledge base, shared by load.py and ask.py."""
from pathlib import Path

from agno.knowledge.embedder.fastembed import FastEmbedEmbedder
from agno.knowledge.knowledge import Knowledge
from agno.vectordb.chroma import ChromaDb

FOLDER = Path(__file__).resolve().parent

knowledge = Knowledge(
    vector_db=ChromaDb(
        collection="agno_study",
        path=str(FOLDER / "chroma_data"),
        persistent_client=True,  # keep the data on disk
        embedder=FastEmbedEmbedder(),  # runs on this computer, no key needed
    ),
    max_results=5,  # chunks given to the LLM; Agno's default is 10
)
