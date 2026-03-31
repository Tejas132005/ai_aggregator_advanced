from pydantic import BaseModel
from typing import List, Dict, Optional
from datetime import datetime

class ChatRequest(BaseModel):
    prompt: str
    models: List[str]  # e.g., ["llama", "gemma", "groq"]
    conversation_id: Optional[int] = None # Link to existing or create new

class ChatResponse(BaseModel):
    responses: Dict[str, str]
    errors: Dict[str, Optional[str]]
    conversation_id: int

class MessageSchema(BaseModel):
    id: int
    prompt: str
    model_name: str
    response: str
    error: Optional[str]
    timestamp: datetime
    
    class Config:
        from_attributes = True

class ConversationSchema(BaseModel):
    id: int
    title: str
    created_at: datetime
    messages: List[MessageSchema] = []
    
    class Config:
        from_attributes = True

class ConversationSimple(BaseModel):
    id: int
    title: str
    created_at: datetime
    
    class Config:
        from_attributes = True
