
import json
import uuid
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from chunking import chunk_text
from embeddings import Embedder
from pinecone_utils import init_pinecone

INPUT_JSON = r"e:\news-rag\src\aptitude_dataset_final.json"
INDEX_NAME = "ragmodel"

# Load data
def load_aptitude_data(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def build_text(entry):
    question = entry.get("question", "")
    options = entry.get("options", {})
    options_str = " | ".join([f"{k}: {v}" for k, v in options.items()])
    answer = entry.get("answer", {}).get("text", "")
    solution = entry.get("solution", "")
    return f"Q: {question}\nOptions: {options_str}\nAnswer: {answer}\nSolution: {solution}"

def process_entries(entries):
    chunks = []
    for entry in entries:
        text = build_text(entry)
        for chunk in chunk_text(text):
            chunks.append({
                "id": str(uuid.uuid4()),
                "text": chunk,
                "metadata": {
                    "question": entry.get("question", ""),
                    "topic": entry.get("topic", "")
                }
            })
    return chunks

def embed_and_upsert(chunks):
    embedder = Embedder()
    texts = [chunk["text"] for chunk in chunks]
    embeddings = embedder.embed(texts)
    index = init_pinecone(index_name=INDEX_NAME, dimension=len(embeddings[0]))
    vectors = [(chunk["id"], embedding, chunk["metadata"]) for chunk, embedding in zip(chunks, embeddings)]
    batch_size = 100
    total = len(vectors)
    for i in range(0, total, batch_size):
        batch = vectors[i:i+batch_size]
        index.upsert(batch)
        print(f"Upserted batch {i//batch_size + 1} ({len(batch)} vectors)...")
    print(f"Upserted {total} aptitude vectors to Pinecone.")

if __name__ == "__main__":
    print("Loading aptitude dataset...")
    entries = load_aptitude_data(INPUT_JSON)
    print(f"Loaded {len(entries)} entries.")
    print("Processing entries...")
    chunks = process_entries(entries)
    print(f"Generated {len(chunks)} chunks.")
    print("Embedding and upserting to Pinecone...")
    embed_and_upsert(chunks)
    print("Done.")
