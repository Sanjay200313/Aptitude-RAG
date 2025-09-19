from sqlalchemy import Column, Integer, String, JSON
from .database import Base

class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    question = Column(String, nullable=False)
    options = Column(JSON, nullable=False)
    answer = Column(JSON, nullable=False)
    explanation = Column(String, nullable=True)
