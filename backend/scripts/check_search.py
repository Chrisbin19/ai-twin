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
save_chunks("doc3", "expert2", "parking.txt", "PUBLIC", [chunk(0, "Free parking is available behind the building.")])
save_chunks("doc4", "expert2", "salaries.txt", "PRIVATE", [chunk(0, "Nurses are paid on the last day of the month.")])


def names(results):
    return {result["name"] for result in results}


results = search("When is the clinic open?")
for result in results:
    print(f"{result['distance']:.2f}  {result['name']}  {result['text']}")

assert results[0]["name"] == "hours.txt" and "Monday" in results[0]["text"], "best match should be the clinic hours"
assert set(results[0]) == {"text", "name", "page", "distance"}, "each result needs text, name, page, distance"
assert len(search("clinic", limit=1)) == 1, "limit is not used"

# the limit is higher than the number of chunks, so these return everything the person may see
assert names(search("clinic", limit=10)) == {"hours.txt", "parking.txt"}, \
    "a visitor should see every expert's PUBLIC chunks and no PRIVATE ones"
assert names(search("clinic", include_private=True, limit=10)) == {
    "hours.txt", "fees.txt", "parking.txt", "salaries.txt"
}, "an expert should see every expert's PUBLIC and PRIVATE chunks"

delete_document("doc1")
assert "hours.txt" not in names(search("clinic")), "deleted chunks still found"
print("\nAll checks passed")
