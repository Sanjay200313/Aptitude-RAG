# def list_gemini_models():
#     client = genai.GenerativeModel
#     try:
#         models = genai.list_models()
#         print("Available Gemini models:")
#         for m in models:
#             print(m)
#     except Exception as e:
#         print(f"Error listing models: {e}")

# # rag_query.py
# import os
# from dotenv import load_dotenv
# from pinecone import Pinecone, ServerlessSpec
# from sentence_transformers import SentenceTransformer
# import google.generativeai as genai

# # Load environment variables from .env
# load_dotenv()
# #  Configure Gemini
# genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

# #  Initialize Pinecone
# PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
# PINECONE_ENV = os.getenv("PINECONE_ENV", "us-east-1")
# pc = Pinecone(api_key=PINECONE_API_KEY)
# index_name = "ragmodel"
# if index_name not in pc.list_indexes().names():
#     pc.create_index(
#         name=index_name,

# rag_query.py
import os
from dotenv import load_dotenv
from pinecone import Pinecone, ServerlessSpec
from sentence_transformers import SentenceTransformer
import google.generativeai as genai

# Load environment variables from .env
load_dotenv()
# 🔹 Configure Gemini
genai.configure(api_key=os.getenv("GOOGLE_API_KEY"))  # type: ignore[attr-defined]

# 🔹 Initialize Pinecone
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
PINECONE_ENV = os.getenv("PINECONE_ENV", "us-east-1")
pc = Pinecone(api_key=PINECONE_API_KEY)
index_name = "ragmodel"
if index_name not in pc.list_indexes().names():
    pc.create_index(
        name=index_name,
        dimension=768,  # Adjust dimension to match your embeddings
        metric="cosine",
        spec=ServerlessSpec(
            cloud="aws",
            region=PINECONE_ENV
        )
    )
index = pc.Index(index_name)

# 🔹 Embedding model (Hugging Face)
embedder = SentenceTransformer("all-mpnet-base-v2")

def retrieve_from_pinecone(query, top_k=3):
    query_embedding = embedder.encode(query).tolist()
    results = index.query(vector=query_embedding, top_k=top_k, include_metadata=True)
    return results

def generate_answer(query):
    # Step 1: Retrieve
    results = retrieve_from_pinecone(query)
    # Pinecone may return an object or dict; handle both
    matches = []
    if hasattr(results, 'matches'):
        matches = results.matches  # type: ignore[attr-defined]
    elif isinstance(results, dict) and "matches" in results:
        matches = results["matches"]
    context = "\n".join([match["metadata"].get("text", "") for match in matches])

    # Step 2: Prompt for Gemini
    prompt = f"""
    You are a helpful assistant. Use the context below to answer the question.

    Context:
    {context}

    Question: {query}
    Answer:
    """

    # Step 3: Call Gemini Pro
    model = genai.GenerativeModel(model_name="models/gemini-1.5-pro-latest")  # type: ignore[attr-defined]
    response = model.generate_content(prompt)

    return response.text
if __name__ == "__main__":
    query = "What are the latest updates on global climate change?"
    answer = generate_answer(query)
    print("\n=== RAG Answer ===")
    print(answer)