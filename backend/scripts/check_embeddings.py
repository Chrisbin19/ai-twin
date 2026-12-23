from app.rag.embeddings import embed_question, embed_texts

texts = [
    "Steps to recover your account",
    "The cafeteria opens at 9 am",
    "Python is a programming language",
]
question = embed_question("is Python a programming language")
print("Numbers per embedding:", len(question))

for text, vector in zip(texts, embed_texts(texts)):
    score = sum(a * b for a, b in zip(question, vector))
    print(f"{score:.2f}  {text}")