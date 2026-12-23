"""Chat with an expert's twin in the terminal:  python -m scripts.check_chat expert@example.com"""
import sys

from sqlalchemy import text

from app.core.database import engine
from app.rag.twin_agent import answer
from app.rag.vector_store import collection

if len(sys.argv) != 2:
    sys.exit("Usage: python -m scripts.check_chat expert@example.com")

query = text("SELECT user_id FROM users WHERE email = :email AND role = 'expert'")
with engine.connect() as connection:
    expert_id = connection.execute(query, {"email": sys.argv[1].strip().lower()}).scalar()
if expert_id is None:
    sys.exit("No expert found with that email")
expert_id = str(expert_id)

# list what a visitor can search
saved = collection.get(
    where={"$and": [{"expert_id": expert_id}, {"visibility": "PUBLIC"}]},
    include=["metadatas"],
)
files = sorted({details["name"] for details in saved["metadatas"]})
print(f"{len(files)} PUBLIC files, {len(saved['ids'])} chunks")
for name in files:
    print("  -", name)

print("\nAsk a question as a visitor, or press Enter to quit.")
while question := input("\nYou: ").strip():
    result = answer(question, expert_id)
    print("\nTwin:", result["answer"])
    for source in result["sources"]:
        page = f", page {source['page']}" if source["page"] else ""
        print(f"  source: {source['name']}{page}")
