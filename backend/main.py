from typing import List
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from sqlalchemy.orm import selectinload

from schemas.chat import ChatRequest, ChatResponse, ConversationSimple, ConversationSchema
from graph.langgraph_flow import multi_model_app
from utils.logger import logger
from models.database import init_db, get_db, Conversation, Message
from dotenv import load_dotenv

load_dotenv()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB (Auto-create tables)
    await init_db()
    logger.info("Database initialized successfully.")
    yield

app = FastAPI(title="AI Multi-Model Chat Aggregator", lifespan=lifespan)

# CORS setup for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/chat", response_model=ChatResponse)
async def chat_interaction(request: ChatRequest, db: AsyncSession = Depends(get_db)):
    """
    Main entry point for multi-model chat interaction with persistence.
    """
    if not request.prompt.strip():
        raise HTTPException(status_code=400, detail="Prompt cannot be empty")
    
    # 1. Ensure Conversation exists
    conversation_id = request.conversation_id
    if not conversation_id:
        new_conv = Conversation(title=request.prompt[:30] + "...")
        db.add(new_conv)
        await db.commit()
        await db.refresh(new_conv)
        conversation_id = new_conv.id

    # 2. Invoke LangGraph Orchestrator
    initial_state = {
        "prompt": request.prompt,
        "models": request.models,
        "responses": {},
        "errors": {}
    }

    try:
        final_state = await multi_model_app.ainvoke(initial_state)
        
        # 3. Persist Messages (One per model response)
        for model in request.models:
            msg = Message(
                conversation_id=conversation_id,
                prompt=request.prompt,
                model_name=model,
                response=final_state["responses"].get(model, ""),
                error=final_state["errors"].get(model)
            )
            db.add(msg)
        
        await db.commit()

        return ChatResponse(
            responses=final_state["responses"],
            errors=final_state["errors"],
            conversation_id=conversation_id
        )
    except Exception as e:
        logger.error(f"Chat Execution Failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/conversations", response_model=List[ConversationSimple])
async def list_conversations(db: AsyncSession = Depends(get_db)):
    """List history for sidebar."""
    result = await db.execute(select(Conversation).order_by(desc(Conversation.created_at)))
    return result.scalars().all()

@app.get("/conversations/{conversation_id}", response_model=ConversationSchema)
async def get_conversation_history(conversation_id: int, db: AsyncSession = Depends(get_db)):
    """Load detailed history of a specific conversation."""
    result = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(Conversation.id == conversation_id)
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conv

@app.delete("/conversations/{conversation_id}")
async def delete_conversation(conversation_id: int, db: AsyncSession = Depends(get_db)):
    """Delete a conversation and its messages."""
    result = await db.execute(select(Conversation).where(Conversation.id == conversation_id))
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    await db.delete(conv)
    await db.commit()
    return {"message": "Deleted"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

