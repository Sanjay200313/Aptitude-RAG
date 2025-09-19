from pinecone import Pinecone, ServerlessSpec
import os
from dotenv import load_dotenv

load_dotenv()

PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
PINECONE_ENV = os.getenv("PINECONE_ENV")

def init_pinecone(index_name="ragmodel", dimension=768):
    pc = Pinecone(api_key=PINECONE_API_KEY)
    # Always delete and recreate the index to ensure correct dimension
    if index_name in pc.list_indexes().names():
        pc.delete_index(index_name)
    pc.create_index(
        name=index_name,
        dimension=dimension,
        metric="cosine",
        spec=ServerlessSpec(
            cloud="aws",
            region=PINECONE_ENV or "us-east-1"
        )
    )
    return pc.Index(index_name)
