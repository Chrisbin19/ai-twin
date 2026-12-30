"""Test search() with sample chunks, without touching your real data:  python -m scripts.check_search"""
import os
import tempfile

os.environ["CHROMA_PATH"] = tempfile.mkdtemp()  # must be set before importing vector_store

from app.rag.vector_store import delete_document, save_chunks, search, set_visibility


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

# the limits are higher than any result, so these return everything the person may see
assert names(search("clinic", limit=10, max_distance=2)) == {"hours.txt", "parking.txt"}, \
    "a visitor should see every expert's PUBLIC chunks and no PRIVATE ones"
assert names(search("clinic", include_private=True, limit=10, max_distance=2)) == {
    "hours.txt", "fees.txt", "parking.txt", "salaries.txt"
}, "an expert should see every expert's PUBLIC and PRIVATE chunks"

# word matches: max_distance=0 leaves out every match by meaning
def by_words(question, **options):
    return names(search(question, max_distance=0, **options))


assert by_words("rupees") == set(), "a visitor found a PRIVATE chunk by its words"
assert by_words("rupees", include_private=True) == {"fees.txt"}, "an expert should find it"
set_visibility("doc2", "PUBLIC")
assert by_words("rupees") == {"fees.txt"}, "a chunk made PUBLIC should be found"
set_visibility("doc2", "PRIVATE")
assert by_words("rupees") == set(), "a chunk made PRIVATE again is still found"

# the same file uploaded three times must fill only one place
for copy in range(3):
    save_chunks(f"copy{copy}", "expert1", "lift.txt", "PUBLIC", [chunk(0, "A lift serves the building.")])
assert [result["name"] for result in search("Is there a lift?")].count("lift.txt") == 1, "repeated text"

delete_document("doc1")
assert "hours.txt" not in names(search("clinic", max_distance=2)), "deleted chunks still found"
assert by_words("dengue mosquitoes") == set(), "deleted chunks still found by their words"
print("\nAll checks passed")
