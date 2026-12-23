import chromadb
client=chromadb.Client()

collection=client.create_collection(name="vehicles")
print("Collection: ",collection.name)
collection.add(
    documents=[
        "abcdefg",
        "hello world",
        "this is kerala",
        "in india"
    ],
    ids=["id1","id2","3","4"]
)

results=collection.query(
    query_texts=["which country is it"],
    n_results=2
)
print(results)