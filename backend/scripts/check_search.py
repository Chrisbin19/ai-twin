"""Test search() with sample chunks, without touching your real data:  python -m scripts.check_search"""
import os
import tempfile

os.environ["CHROMA_PATH"] = tempfile.mkdtemp()  # must be set before importing vector_store

from app.rag.vector_store import delete_document, save_chunks, search


def chunk(number, text):
    return {"chunk_number": number, "page": None, "text": text}


save_chunks("doc1", "expert1", "hours.txt", "PUBLIC", [
    chunk(0, "The clinic is open Monday to Saturday, 9 AM to 1 PM."),
    chunk(1, "Dengue is spread by mosquitoes during the monsoon."),
])
save_chunks("doc2", "expert1", "fees.txt", "PRIVATE", [chunk(0, "A consultation costs 500 rupees.")])
save_chunks("doc3", "expert2", "other.txt", "PUBLIC", [chunk(0, "Our law office is open on Sundays.")])


def names(results):
    return {result["name"] for result in results}


results = search("When is the clinic open?", "expert1")
for result in results:
    print(f"{result['distance']:.2f}  {result['name']}  {result['text']}")

assert results[0]["name"] == "hours.txt" and "Monday" in results[0]["text"], "best match should be the clinic hours"
assert set(results[0]) == {"text", "name", "page", "distance"}, "each result needs text, name, page, distance"
assert len(search("clinic", "expert1", limit=1)) == 1, "limit is not used"

fees = "How much is a consultation?"
assert "fees.txt" not in names(search(fees, "expert1")), "PRIVATE chunk leaked to a visitor"
assert "fees.txt" in names(search(fees, "expert1", include_private=True)), "expert should see PRIVATE chunks"
assert "other.txt" not in names(search("open", "expert1", include_private=True)), "another expert's chunk leaked"
assert search("open", "nobody") == [], "unknown expert should return an empty list"

delete_document("doc1")
assert "hours.txt" not in names(search("clinic", "expert1")), "deleted chunks still found"
print("\nAll checks passed")
