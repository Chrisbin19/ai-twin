from chromadb.utils.embedding_functions import ONNXMiniLM_L6_V2

model = ONNXMiniLM_L6_V2()


def embed_texts(texts: list[str]) -> list[list[float]]:
    return [vector.tolist() for vector in model(texts)]


def embed_question(question: str) -> list[float]:
    return embed_texts([question])[0]