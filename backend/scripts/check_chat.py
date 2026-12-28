"""Chat with the twin in the terminal, as a visitor:  python -m scripts.check_chat

Add --expert to search PRIVATE documents too, as an expert would.
"""
import sys

from app.rag.twin_agent import answer
from app.rag.vector_store import collection

if sys.argv[1:] not in ([], ["--expert"]):
    sys.exit("Usage: python -m scripts.check_chat [--expert]")
is_expert = "--expert" in sys.argv

# list what this person can search
saved = collection.get(
    where=None if is_expert else {"visibility": "PUBLIC"},
    include=["metadatas"],
)
files = sorted({(details["name"], details["visibility"]) for details in saved["metadatas"]})
print(f"{len(files)} files, {len(saved['ids'])} chunks")
for name, visibility in files:
    print(f"  - {name} ({visibility})")

print(f"\nAsk a question as {'an expert' if is_expert else 'a visitor'}, or press Enter to quit.")
history = []
while question := input("\nYou: ").strip():
    result = answer(question, include_private=is_expert, history=history[-6:])
    print("\nTwin: ", end="")
    text = ""
    for piece in result["pieces"]:
        text += piece
        print(piece, end="", flush=True)
    print()
    history += [{"role": "user", "text": question}, {"role": "assistant", "text": text}]
    for source in result["sources"]:
        page = f", page {source['page']}" if source["page"] else ""
        print(f"  source: {source['name']}{page}")
