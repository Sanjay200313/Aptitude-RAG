

from fastapi import FastAPI, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Dict
from . import models, database
from fastapi.middleware.cors import CORSMiddleware
import sys, os
from dotenv import load_dotenv

# For RAG pipeline import
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
project_root_env_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '.env'))
load_dotenv(dotenv_path=project_root_env_path)
load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Or specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create tables
models.Base.metadata.create_all(bind=database.engine)

# Dependency
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Feedback Pydantic schema
class AnswerModel(BaseModel):
    letter: str
    text: str

class FeedbackCreate(BaseModel):
    question: str
    options: Dict[str, str]
    answer: AnswerModel
    explanation: str = None

class FeedbackResponse(FeedbackCreate):
    id: int
    class Config:
        from_attributes = True

@app.get("/")
def root():
    return {"message": "Feedback API is running 🚀"}

@app.post("/feedback", response_model=FeedbackResponse)
def create_feedback(feedback: FeedbackCreate, db: Session = Depends(get_db)):
    print("Received feedback:", feedback.dict())
    db_feedback = models.Feedback(
        question=feedback.question,
        options=feedback.options,
        answer=feedback.answer.dict(),
        explanation=feedback.explanation
    )
    db.add(db_feedback)
    db.commit()
    db.refresh(db_feedback)
    return db_feedback

@app.get("/feedback/", response_model=List[FeedbackResponse])
def get_feedback(db: Session = Depends(get_db)):
    return db.query(models.Feedback).all()

# --- RAG Chat Endpoint ---
class AskRequest(BaseModel):
    query: str

@app.post("/ask")
def ask(request: AskRequest):
    try:
        # Import here to avoid circular import issues
        from src.rag_query import generate_answer
        answer = generate_answer(request.query)
        return {"query": request.query, "answer": answer}
    except Exception as e:
        print(f"RAG error: {e}")
        return {"query": request.query, "answer": f"Error: {str(e)}"}